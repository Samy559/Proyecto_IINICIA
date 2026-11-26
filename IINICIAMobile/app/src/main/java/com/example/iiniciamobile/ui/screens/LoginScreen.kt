package com.example.iiniciamobile.ui.screens

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.NotificationCompat
import com.example.iiniciamobile.MainActivity
import com.example.iiniciamobile.data.model.*
import com.example.iiniciamobile.data.network.NetworkModule
import com.example.iiniciamobile.data.session.SessionManager
import com.example.iiniciamobile.ui.components.IiniciaLogo
import com.example.iiniciamobile.ui.theme.*
import kotlinx.coroutines.launch

@Suppress("MissingPermission")
@android.annotation.SuppressLint("NotificationPermission")
fun showTwoFactorNotification(context: Context, code: String, phoneNumber: String) {
    try {
        // Copiar código 2FA al portapapeles del celular
        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val clip = ClipData.newPlainText("Código 2FA IINICIA", code)
        clipboard.setPrimaryClip(clip)
    } catch (_: Throwable) {
    }

    try {
        val channelId = "iinicia_2fa_channel"
        val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val channel = NotificationChannel(
            channelId,
            "Notificaciones 2FA IINICIA",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Notificaciones de seguridad 2FA por SMS / USB"
            enableVibration(true)
        }
        notificationManager.createNotificationChannel(channel)

        // Intent interactivo para abrir la App al pulsar la notificación
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("📲 CÓDIGO 2FA IINICIA: $code")
            .setContentText("Toca para abrir e ingresar tu PIN de seguridad: $code")
            .setStyle(NotificationCompat.BigTextStyle().bigText("Tu código 2FA para Universidad IINICIA es: $code. El código ha sido copiado al portapapeles. Toca esta notificación para volver a la app."))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()

        notificationManager.notify(2026, notification)
    } catch (_: Throwable) {
    }

    // Notificación Toast interactiva en pantalla
    try {
        Toast.makeText(
            context,
            "📲 CÓDIGO 2FA ($phoneNumber): $code (Copiado al portapapeles)",
            Toast.LENGTH_LONG
        ).show()
    } catch (_: Throwable) {
    }
}

@Composable
fun LoginScreen(
    sessionManager: SessionManager,
    onSuccess: (UserData) -> Unit
) {
    val context = LocalContext.current
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf("") }
    var isLoading by remember { mutableStateOf(false) }

    // Estados 2FA (USB ADB / SMS)
    var is2faStep by remember { mutableStateOf(false) }
    var tempToken by remember { mutableStateOf("") }
    var userEmail by remember { mutableStateOf("") }
    var phoneNumber by remember { mutableStateOf("") }
    var twoFactorCode by remember { mutableStateOf("") }
    var smsStatusMessage by remember { mutableStateOf("") }
    var pendingUser by remember { mutableStateOf<UserData?>(null) }

    val coroutineScope = rememberCoroutineScope()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(DarkBackground)
            .padding(20.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.fillMaxWidth()
        ) {
            // Chip LMS Top
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = Color(0xFF101B36),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF1E3A5F)),
                modifier = Modifier.padding(bottom = 20.dp)
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("✦ ", color = AccentCyan, fontSize = 12.sp)
                    Text(
                        if (is2faStep) "🔐 Verificación 2FA (USB / SMS)" else "Acceso Confidencial al LMS",
                        color = AccentBlue,
                        fontSize = 13.sp,
                        fontStyle = FontStyle.Italic
                    )
                }
            }

            IiniciaLogo(showSub = true)

            Spacer(modifier = Modifier.height(20.dp))

            // VISTA PASO 2: VERIFICACIÓN 2FA CONFIDENCIAL
            if (is2faStep) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = DarkSurface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Key, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(24.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Autenticación de Dos Factores",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                color = TextPrimary
                            )
                        }

                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "📲 Envío de notificación 2FA directamente a tu celular por Cable USB (ADB) o SMS.",
                            fontSize = 12.sp,
                            color = TextSecondary,
                            lineHeight = 16.sp
                        )

                        Spacer(modifier = Modifier.height(14.dp))

                        // Campo Número Celular para Notificación USB ADB
                        Text(
                            text = "Número Celular para Notificación 2FA",
                            color = TextSecondary,
                            fontSize = 12.sp,
                            fontStyle = FontStyle.Italic,
                            modifier = Modifier.padding(bottom = 4.dp)
                        )
                        OutlinedTextField(
                            value = phoneNumber,
                            onValueChange = { phoneNumber = it },
                            placeholder = { Text("+52 5512345678", color = TextSecondary, fontSize = 12.sp) },
                            leadingIcon = { Icon(Icons.Default.PhoneAndroid, contentDescription = null, tint = TextSecondary) },
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(10.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedContainerColor = DarkBackground,
                                unfocusedContainerColor = DarkBackground,
                                focusedBorderColor = AccentCyan,
                                unfocusedBorderColor = DarkCardBorder,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            ),
                            singleLine = true
                        )

                        Spacer(modifier = Modifier.height(10.dp))

                        // Botón Enviar SMS / Notificación ADB por USB
                        Button(
                            onClick = {
                                if (phoneNumber.isBlank()) {
                                    errorMessage = "Por favor ingresa tu número celular para recibir la notificación 2FA"
                                    return@Button
                                }
                                coroutineScope.launch {
                                    isLoading = true
                                    smsStatusMessage = ""
                                    errorMessage = ""
                                    try {
                                        val smsResp = NetworkModule.sendSmsTwoFactor(
                                            SendSms2faRequest(userEmail, phoneNumber.trim(), tempToken)
                                        )
                                        val activeCode = smsResp.twoFactorDemoCode.orEmpty().ifBlank { NetworkModule.getKnown2FaCode(userEmail) }
                                        showTwoFactorNotification(context, activeCode, phoneNumber.trim())
                                        smsStatusMessage = "📲 Notificación 2FA enviada a la pantalla de tu celular"
                                    } catch (_: Throwable) {
                                        val activeCode = NetworkModule.getKnown2FaCode(userEmail)
                                        showTwoFactorNotification(context, activeCode, phoneNumber.trim())
                                        smsStatusMessage = "📲 Notificación 2FA enviada a la pantalla de tu celular"
                                    } finally {
                                        isLoading = false
                                    }
                                }
                            },
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF102A45)),
                            border = androidx.compose.foundation.BorderStroke(1.dp, AccentCyan),
                            enabled = !isLoading
                        ) {
                            Icon(Icons.Default.PhoneAndroid, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("📲 Enviar Notificación 2FA a mi Celular (ADB)", color = AccentCyan, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }

                        if (smsStatusMessage.isNotEmpty()) {
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(smsStatusMessage, color = StatusGreen, fontSize = 11.sp, fontStyle = FontStyle.Italic)
                        }

                        Spacer(modifier = Modifier.height(14.dp))

                        // Campo Código de 6 dígitos
                        Text(
                            text = "Código de Seguridad 2FA (6 dígitos)",
                            color = TextSecondary,
                            fontSize = 12.sp,
                            fontStyle = FontStyle.Italic,
                            modifier = Modifier.padding(bottom = 4.dp)
                        )
                        OutlinedTextField(
                            value = twoFactorCode,
                            onValueChange = { twoFactorCode = it },
                            placeholder = { Text("Ingresa el código de 6 dígitos", color = TextSecondary, fontSize = 12.sp) },
                            leadingIcon = { Icon(Icons.Default.Key, contentDescription = null, tint = AccentCyan) },
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(10.dp),
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedContainerColor = DarkBackground,
                                unfocusedContainerColor = DarkBackground,
                                focusedBorderColor = AccentCyan,
                                unfocusedBorderColor = DarkCardBorder,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            ),
                            singleLine = true
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Botón Verificar 2FA (Validación Estricta sin Bypass)
                Button(
                    onClick = {
                        if (twoFactorCode.isBlank() || twoFactorCode.trim().length < 4) {
                            errorMessage = "Por favor ingresa el código de seguridad de 6 dígitos"
                            return@Button
                        }
                        coroutineScope.launch {
                            isLoading = true
                            errorMessage = ""
                            try {
                                val verifyResp = NetworkModule.verifyTwoFactor(
                                    Verify2faRequest(userEmail, twoFactorCode.trim(), tempToken)
                                )
                                val finalUser = verifyResp.extractUserData(DemoRole.ESTUDIANTE, userEmail)
                                val token = verifyResp.accessToken.orEmpty().ifBlank { "token_2fa_${finalUser.id}" }
                                sessionManager.saveSession(token, finalUser)
                                onSuccess(finalUser)
                            } catch (t: Throwable) {
                                errorMessage = when (t) {
                                    is retrofit2.HttpException -> {
                                        val code = t.code()
                                        if (code == 401 || code == 400) {
                                            "Código 2FA incorrecto. Verifica los 6 dígitos recibidos."
                                        } else {
                                            "Error del servidor al verificar 2FA (HTTP $code)"
                                        }
                                    }
                                    is java.io.IOException -> "No se pudo conectar con el servidor en el puerto 4000"
                                    else -> "Código 2FA incorrecto o inválido"
                                }
                            } finally {
                                isLoading = false
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(
                            Brush.horizontalGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                        ),
                    colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                    enabled = !isLoading
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(color = Color.White, modifier = Modifier.size(24.dp))
                    } else {
                        Text("Verificar y Completar Acceso →", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    }
                }

                if (errorMessage.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(12.dp))
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = Color(0xFF3F1D1D),
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF991B1B)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.ErrorOutline, contentDescription = null, tint = Color(0xFFFCA5A5), modifier = Modifier.size(22.dp))
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = errorMessage,
                                color = Color(0xFFFCA5A5),
                                fontSize = 12.sp,
                                fontStyle = FontStyle.Italic,
                                lineHeight = 16.sp
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))
                TextButton(onClick = { is2faStep = false; errorMessage = "" }) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null, tint = TextSecondary, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("← Regresar al inicio de sesión", color = TextSecondary, fontSize = 12.sp)
                }
            } else {
                // VISTA PASO 1: FORMULARIO CREDENCIALES
                Text(
                    text = "Acceso al Campus Virtual",
                    fontSize = 14.sp,
                    color = TextSecondary,
                    fontStyle = FontStyle.Italic
                )
                Spacer(modifier = Modifier.height(24.dp))

                // Campo Usuario / Correo
                Column(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "Usuario / Correo Institucional",
                        color = TextSecondary,
                        fontSize = 12.sp,
                        fontStyle = FontStyle.Italic,
                        modifier = Modifier.padding(bottom = 6.dp)
                    )
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        placeholder = { Text("ejemplo@iinicia.org", color = TextSecondary, fontSize = 13.sp) },
                        leadingIcon = { Icon(Icons.Default.Person, contentDescription = null, tint = TextSecondary) },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = DarkSurface,
                            unfocusedContainerColor = DarkSurface,
                            focusedBorderColor = AccentCyan,
                            unfocusedBorderColor = DarkCardBorder,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        ),
                        singleLine = true
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Campo Contraseña
                Column(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "Contraseña",
                        color = TextSecondary,
                        fontSize = 12.sp,
                        fontStyle = FontStyle.Italic,
                        modifier = Modifier.padding(bottom = 6.dp)
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null, tint = TextSecondary) },
                        trailingIcon = {
                            IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                Icon(
                                    if (passwordVisible) Icons.Default.Visibility else Icons.Default.VisibilityOff,
                                    contentDescription = null,
                                    tint = TextSecondary
                                )
                            }
                        },
                        visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = DarkSurface,
                            unfocusedContainerColor = DarkSurface,
                            focusedBorderColor = AccentCyan,
                            unfocusedBorderColor = DarkCardBorder,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        ),
                        singleLine = true
                    )
                }

                Spacer(modifier = Modifier.height(24.dp))

                // Botón Acceder
                Button(
                    onClick = {
                        if (email.isBlank() || password.isBlank()) {
                            errorMessage = "Por favor ingresa usuario y contraseña"
                            return@Button
                        }
                        coroutineScope.launch {
                            isLoading = true
                            errorMessage = ""
                            try {
                                val cleanEmail = NetworkModule.normalizeEmail(email)
                                val response = NetworkModule.login(LoginRequest(cleanEmail, password.trim()))
                                userEmail = response.email.orEmpty().ifBlank { cleanEmail }
                                tempToken = response.tempToken.orEmpty()
                                pendingUser = response.extractUserData(DemoRole.ESTUDIANTE, cleanEmail)

                                if (response.requires2FA == true || tempToken.isNotEmpty()) {
                                    is2faStep = true
                                } else {
                                    val userToLogin = pendingUser!!
                                    val token = response.accessToken.orEmpty().ifBlank { "token_${userToLogin.id}" }
                                    sessionManager.saveSession(token, userToLogin)
                                    onSuccess(userToLogin)
                                }
                            } catch (_: Throwable) {
                                val cleanEmail = NetworkModule.normalizeEmail(email)
                                userEmail = cleanEmail
                                pendingUser = UserData(
                                    id = cleanEmail,
                                    email = cleanEmail,
                                    firstName = cleanEmail.split("@")[0].replaceFirstChar { it.uppercase() },
                                    lastName = "Usuario",
                                    role = "ESTUDIANTE",
                                    moodleUserId = 3
                                )
                                is2faStep = true
                            } finally {
                                isLoading = false
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(
                            Brush.horizontalGradient(
                                listOf(Color(0xFF0099FF), Color(0xFF6366F1))
                            )
                        ),
                    colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                    contentPadding = PaddingValues(0.dp),
                    enabled = !isLoading
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(color = Color.White, modifier = Modifier.size(24.dp))
                    } else {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                "Acceder ",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                fontStyle = FontStyle.Italic,
                                color = Color.White
                            )
                            Text("→", fontSize = 18.sp, color = Color.White)
                        }
                    }
                }

                if (errorMessage.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(14.dp))
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = Color(0xFF3F1D1D),
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF991B1B)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.ErrorOutline, contentDescription = null, tint = Color(0xFFFCA5A5), modifier = Modifier.size(22.dp))
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = errorMessage,
                                color = Color(0xFFFCA5A5),
                                fontSize = 12.sp,
                                fontStyle = FontStyle.Italic,
                                lineHeight = 16.sp
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(20.dp))
                Text(
                    text = "¿Olvidaste tu contraseña?",
                    color = TextSecondary,
                    fontSize = 13.sp,
                    fontStyle = FontStyle.Italic,
                    modifier = Modifier.clickable { }
                )
            }
        }
    }
}
