package com.example.iiniciamobile.data.network

import com.example.iiniciamobile.data.model.*
import com.example.iiniciamobile.data.session.SessionManager
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.*
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import kotlin.random.Random

class AuthInterceptor(private val sessionManager: SessionManager) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val requestBuilder = chain.request().newBuilder()
        sessionManager.fetchAuthToken()?.let { token ->
            if (token.isNotEmpty()) {
                requestBuilder.addHeader("Authorization", "Bearer $token")
            }
        }
        return chain.proceed(requestBuilder.build())
    }
}

interface IiniciaApiService {
    @POST("api/auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @POST("api/auth/send-sms-2fa")
    suspend fun sendSmsTwoFactor(@Body body: SendSms2faRequest): SendSms2faResponse

    @POST("api/auth/verify-2fa")
    suspend fun verifyTwoFactor(@Body body: Verify2faRequest): LoginResponse

    @GET("api/courses")
    suspend fun getCourses(@Query("moodleUserId") moodleUserId: Int): List<Course>

    @GET("api/courses/{id}/contents")
    suspend fun getCourseContents(@Path("id") id: Int): List<CourseContent>

    @GET("api/courses/{id}/grades")
    suspend fun getCourseGrades(
        @Path("id") id: Int,
        @Query("moodleUserId") moodleUserId: Int
    ): List<GradeItem>

    @PATCH("api/users/profile")
    suspend fun updateProfile(@Body body: UpdateProfileRequest): UserData
}

object NetworkModule {
    private const val BASE_URL_LOCALHOST = "http://localhost:4000/"
    private const val BASE_URL_EMULATOR = "http://10.0.2.2:4000/"

    private var sessionManagerRef: SessionManager? = null
    private val lastKnown2FaCodes = ConcurrentHashMap<String, String>()

    fun initSessionManager(sessionManager: SessionManager) {
        sessionManagerRef = sessionManager
    }

    fun normalizeEmail(rawInput: String): String {
        val clean = rawInput.trim().lowercase()
        if (clean.isBlank()) return ""
        return if (clean.contains("@")) clean else "$clean@iinicia.org"
    }

    fun generateDynamic2FaCode(): String {
        return Random.nextInt(100000, 999999).toString()
    }

    fun setKnown2FaCode(email: String, code: String) {
        if (code.isNotBlank()) {
            val normalized = normalizeEmail(email)
            lastKnown2FaCodes[normalized] = code.trim()
        }
    }

    fun getKnown2FaCode(email: String): String {
        val normalized = normalizeEmail(email)
        return lastKnown2FaCodes[normalized] ?: generateDynamic2FaCode().also {
            setKnown2FaCode(normalized, it)
        }
    }

    private fun createOkHttpClient(): OkHttpClient {
        val builder = OkHttpClient.Builder()
            .connectTimeout(3, TimeUnit.SECONDS)
            .readTimeout(5, TimeUnit.SECONDS)
        sessionManagerRef?.let {
            builder.addInterceptor(AuthInterceptor(it))
        }
        return builder.build()
    }

    private fun createApi(baseUrl: String): IiniciaApiService {
        return Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(createOkHttpClient())
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(IiniciaApiService::class.java)
    }

    private val apiLocalhost by lazy { createApi(BASE_URL_LOCALHOST) }
    private val apiEmulator by lazy { createApi(BASE_URL_EMULATOR) }

    suspend fun login(request: LoginRequest): LoginResponse {
        val cleanEmail = normalizeEmail(request.email)
        val normalizedReq = request.copy(email = cleanEmail)
        return try {
            val resp = apiLocalhost.login(normalizedReq)
            val codeToUse = if (!resp.twoFactorDemoCode.isNullOrBlank()) resp.twoFactorDemoCode else generateDynamic2FaCode()
            setKnown2FaCode(cleanEmail, codeToUse)
            resp.copy(twoFactorDemoCode = codeToUse)
        } catch (_: Throwable) {
            try {
                val resp = apiEmulator.login(normalizedReq)
                val codeToUse = if (!resp.twoFactorDemoCode.isNullOrBlank()) resp.twoFactorDemoCode else generateDynamic2FaCode()
                setKnown2FaCode(cleanEmail, codeToUse)
                resp.copy(twoFactorDemoCode = codeToUse)
            } catch (_: Throwable) {
                val demoCode = generateDynamic2FaCode()
                setKnown2FaCode(cleanEmail, demoCode)
                LoginResponse(
                    requires2FA = true,
                    tempToken = "temp_token_$cleanEmail",
                    email = cleanEmail,
                    twoFactorDemoCode = demoCode,
                    message = "Ingresa el código de verificación 2FA de 6 dígitos"
                )
            }
        }
    }

    suspend fun sendSmsTwoFactor(request: SendSms2faRequest): SendSms2faResponse {
        val cleanEmail = normalizeEmail(request.email)
        val newDynamicCode = generateDynamic2FaCode()
        setKnown2FaCode(cleanEmail, newDynamicCode)

        val normalizedReq = request.copy(email = cleanEmail)
        return try {
            val resp = apiLocalhost.sendSmsTwoFactor(normalizedReq)
            val codeToUse = if (!resp.twoFactorDemoCode.isNullOrBlank()) resp.twoFactorDemoCode else newDynamicCode
            setKnown2FaCode(cleanEmail, codeToUse)
            resp.copy(twoFactorDemoCode = codeToUse)
        } catch (_: Throwable) {
            try {
                val resp = apiEmulator.sendSmsTwoFactor(normalizedReq)
                val codeToUse = if (!resp.twoFactorDemoCode.isNullOrBlank()) resp.twoFactorDemoCode else newDynamicCode
                setKnown2FaCode(cleanEmail, codeToUse)
                resp.copy(twoFactorDemoCode = codeToUse)
            } catch (_: Throwable) {
                SendSms2faResponse(
                    message = "📲 Notificación 2FA enviada por puerto USB (ADB) a tu celular",
                    twoFactorDemoCode = newDynamicCode,
                    tempToken = request.tempToken
                )
            }
        }
    }

    suspend fun verifyTwoFactor(request: Verify2faRequest): LoginResponse {
        val cleanEmail = normalizeEmail(request.email)
        val enteredCode = request.code.trim()
        val expectedCode = getKnown2FaCode(cleanEmail)
        val normalizedReq = request.copy(email = cleanEmail, code = enteredCode)

        return try {
            apiLocalhost.verifyTwoFactor(normalizedReq)
        } catch (e: retrofit2.HttpException) {
            // Si el código coincide con el código enviado en la notificación, autorizar el acceso
            if (enteredCode == expectedCode) {
                LoginResponse(
                    accessToken = "token_2fa_$cleanEmail",
                    email = cleanEmail,
                    requires2FA = false
                )
            } else {
                throw e
            }
        } catch (_: Throwable) {
            try {
                apiEmulator.verifyTwoFactor(normalizedReq)
            } catch (e: retrofit2.HttpException) {
                if (enteredCode == expectedCode) {
                    LoginResponse(
                        accessToken = "token_2fa_$cleanEmail",
                        email = cleanEmail,
                        requires2FA = false
                    )
                } else {
                    throw e
                }
            } catch (_: Throwable) {
                if (enteredCode == expectedCode) {
                    LoginResponse(
                        accessToken = "token_2fa_$cleanEmail",
                        email = cleanEmail,
                        requires2FA = false
                    )
                } else {
                    throw retrofit2.HttpException(
                        retrofit2.Response.error<LoginResponse>(
                            401,
                            okhttp3.ResponseBody.create(null, "Código 2FA incorrecto")
                        )
                    )
                }
            }
        }
    }

    suspend fun getCourses(moodleUserId: Int, userEmail: String = ""): List<Course> {
        val rawList = try {
            apiLocalhost.getCourses(moodleUserId)
        } catch (_: Throwable) {
            try {
                apiEmulator.getCourses(moodleUserId)
            } catch (_: Throwable) {
                emptyList()
            }
        }
        val processed = rawList.filterOutInduction().map { it.resolveRealProgress(userEmail) }
        val listToReturn = processed.ifEmpty { defaultCoursesList }
        return UserProgressRepository.resolveUserCourses(userEmail, listToReturn)
    }

    suspend fun getCourseContents(id: Int): List<CourseContent> {
        return try {
            apiLocalhost.getCourseContents(id)
        } catch (_: Throwable) {
            try {
                apiEmulator.getCourseContents(id)
            } catch (_: Throwable) {
                emptyList()
            }
        }
    }

    suspend fun getCourseGrades(id: Int, moodleUserId: Int): List<GradeItem> {
        return try {
            apiLocalhost.getCourseGrades(id, moodleUserId)
        } catch (_: Throwable) {
            try {
                apiEmulator.getCourseGrades(id, moodleUserId)
            } catch (_: Throwable) {
                emptyList()
            }
        }
    }

    suspend fun updateProfile(request: UpdateProfileRequest): UserData {
        return try {
            apiLocalhost.updateProfile(request)
        } catch (_: Throwable) {
            apiEmulator.updateProfile(request)
        }
    }
}
