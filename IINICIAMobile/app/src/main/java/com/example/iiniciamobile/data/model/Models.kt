package com.example.iiniciamobile.data.model

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Assignment
import androidx.compose.material.icons.filled.CoPresent
import androidx.compose.material.icons.filled.School
import androidx.compose.ui.graphics.vector.ImageVector
import java.util.concurrent.ConcurrentHashMap

// --- Modelos de Autenticación y Usuario ---
data class LoginRequest(
    val email: String,
    val password: String
)

data class UserData(
    val id: String = "",
    val email: String = "",
    val firstName: String = "",
    val lastName: String = "",
    val role: String = "",
    val moodleUserId: Int = 0,
    val matricula: String? = null
) {
    val fullName: String
        get() {
            val name = "$firstName $lastName".trim()
            if (name.isNotBlank()) return name
            val handle = email.split("@")[0].ifBlank { id }
            return handle.replaceFirstChar { it.uppercase() }
        }
}

data class LoginResponse(
    val accessToken: String? = "",
    val user: UserData? = null,
    val id: String? = null,
    val email: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val role: String? = null,
    val moodleUserId: Int? = null,
    val requires2FA: Boolean? = false,
    val tempToken: String? = "",
    val twoFactorDemoCode: String? = "",
    val twoFactorSecret: String? = "",
    val message: String? = ""
) {
    fun extractUserData(defaultRole: DemoRole, inputEmail: String): UserData {
        val cleanInput = inputEmail.trim().lowercase()

        // Sincronización con el Panel Moodle (Samuel Correa - 20260002)
        if (cleanInput.contains("20260002") || cleanInput.contains("samuel")) {
            return UserData(
                id = user?.id?.ifBlank { cleanInput } ?: cleanInput,
                email = "20260002@iinicia.org",
                firstName = "Samuel",
                lastName = "Correa",
                role = "ESTUDIANTE",
                moodleUserId = 9,
                matricula = "20260002"
            )
        }

        // Sincronización con el Panel Moodle (Emma Hart - 20260001)
        if (cleanInput.contains("20260001") || cleanInput.contains("emma")) {
            return UserData(
                id = user?.id?.ifBlank { cleanInput } ?: cleanInput,
                email = "20260001@iinicia.org",
                firstName = "Emma",
                lastName = "Hart",
                role = "ESTUDIANTE",
                moodleUserId = 8,
                matricula = "20260001"
            )
        }

        val matchingRole = DemoRole.entries.firstOrNull {
            it.username.equals(cleanInput, ignoreCase = true) ||
                    cleanInput.startsWith(it.username.split("@")[0])
        } ?: defaultRole

        if (user != null) {
            return UserData(
                id = user.id.ifBlank { cleanInput },
                email = user.email.ifBlank { cleanInput },
                firstName = user.firstName.ifBlank { matchingRole.firstName },
                lastName = user.lastName.ifBlank { matchingRole.lastName },
                role = user.role.ifBlank { matchingRole.roleTitle },
                moodleUserId = if (user.moodleUserId != 0) user.moodleUserId else matchingRole.moodleUserId,
                matricula = user.matricula ?: (if (user.email.endsWith("@iinicia.org")) user.email.split("@")[0] else null)
            )
        }

        return UserData(
            id = cleanInput,
            email = cleanInput,
            firstName = matchingRole.firstName,
            lastName = matchingRole.lastName,
            role = matchingRole.roleTitle,
            moodleUserId = matchingRole.moodleUserId,
            matricula = if (cleanInput.endsWith("@iinicia.org")) cleanInput.split("@")[0] else null
        )
    }
}

// --- DTOs de Autenticación 2FA (USB ADB / SMS) ---
data class Verify2faRequest(
    val email: String,
    val code: String,
    val tempToken: String? = null
)

data class SendSms2faRequest(
    val email: String,
    val phone: String,
    val tempToken: String? = null
)

data class SendSms2faResponse(
    val message: String? = "",
    val twoFactorDemoCode: String? = "",
    val tempToken: String? = ""
)

data class UpdateProfileRequest(
    val firstName: String? = null,
    val lastName: String? = null,
    val password: String? = null
)

// --- Repositorio de Avance Sincronizado Moodle ---
object UserProgressRepository {
    private val userCompletedActivities = ConcurrentHashMap<String, MutableSet<String>>()

    fun isActivityCompleted(userEmail: String, activityId: String): Boolean {
        val cleanEmail = userEmail.trim().lowercase()
        if (!userCompletedActivities.containsKey(cleanEmail)) {
            // Sincronizado con Moodle: Tanto Samuel Correa (20260002) como Emma Hart (20260001) tienen 100% en Base de Datos (id 1)
            if (cleanEmail.contains("20260001") || cleanEmail.contains("20260002") || cleanEmail.contains("emma") || cleanEmail.contains("samuel")) {
                userCompletedActivities[cleanEmail] = mutableSetOf("act-bd-1", "act-bd-2", "act-bd-3", "act-bd-4")
            } else {
                userCompletedActivities[cleanEmail] = mutableSetOf()
            }
        }
        return userCompletedActivities[cleanEmail]?.contains(activityId) == true
    }

    fun markActivityCompleted(userEmail: String, activityId: String) {
        val cleanEmail = userEmail.trim().lowercase()
        val set = userCompletedActivities.getOrPut(cleanEmail) { mutableSetOf() }
        set.add(activityId)
    }

    fun getCourseProgressForUser(userEmail: String, courseId: Int): Int {
        val cleanEmail = userEmail.trim().lowercase()
        // Ambas cuentas registradas en Moodle (20260001 y 20260002) tienen 100% en Base de Datos (Course 1)
        if (courseId == 1 && (cleanEmail.contains("20260001") || cleanEmail.contains("20260002") || cleanEmail.contains("emma") || cleanEmail.contains("samuel"))) {
            return 100
        }
        val acts = sampleCourseActivities.filter { it.courseId == courseId }
        if (acts.isEmpty()) return 0
        val completedCount = acts.count { isActivityCompleted(userEmail, it.id) }
        return ((completedCount.toFloat() / acts.size) * 100).toInt()
    }

    fun resolveUserCourses(userEmail: String, rawCourses: List<Course>): List<Course> {
        val cleanEmail = userEmail.trim().lowercase()
        return rawCourses.map { course ->
            val userPct = getCourseProgressForUser(cleanEmail, course.id)
            val isDone = userPct >= 100
            course.copy(
                progress = userPct,
                completed = isDone,
                badge = if (isDone) "100% Completado" else (if (course.isEnrolled) "Inscrito" else course.badge),
                nextActivity = if (isDone) "Curso 100% Completado ✓" else (if (userPct > 0) "Avance: $userPct%" else "Avance de Tareas Moodle")
            )
        }
    }
}

// --- Modelos de Cursos, Temas y Calificaciones ---
data class Course(
    val id: Int = 0,
    val fullname: String? = "",
    val shortname: String? = "",
    val progress: Int = 0,
    val completed: Boolean? = false,
    val instructor: String? = "",
    val nextActivity: String? = "",
    val slug: String? = "",
    val isEnrolled: Boolean = true,
    val duration: String? = "20 Horas",
    val level: String? = "Intermedio",
    val category: String? = "Cursos",
    val badge: String? = "Free"
) {
    val realProgress: Int
        get() = when {
            completed == true -> 100
            progress >= 100 -> 100
            else -> progress.coerceIn(0, 100)
        }

    fun resolveRealProgress(userEmail: String = ""): Course {
        val cleanEmail = userEmail.trim().lowercase()
        val match = defaultCoursesList.firstOrNull {
            it.id == this.id || it.shortname.equals(this.shortname, ignoreCase = true)
        }
        val calculatedProgress = if (cleanEmail.isNotBlank()) {
            UserProgressRepository.getCourseProgressForUser(cleanEmail, this.id)
        } else {
            this.progress
        }
        val finalProgress = if (this.completed == true || calculatedProgress >= 100) 100 else calculatedProgress
        val finalCompleted = finalProgress >= 100

        return this.copy(
            progress = finalProgress,
            completed = finalCompleted,
            isEnrolled = match?.isEnrolled ?: this.isEnrolled,
            instructor = if (this.instructor.isNullOrBlank()) match?.instructor else this.instructor,
            nextActivity = if (finalCompleted) "Curso 100% Completado ✓" else (if (finalProgress > 0) "Avance: $finalProgress%" else match?.nextActivity),
            duration = if (this.duration.isNullOrBlank()) match?.duration else this.duration,
            level = if (this.level.isNullOrBlank()) match?.level else this.level,
            category = if (this.category.isNullOrBlank()) match?.category else this.category,
            badge = if (finalCompleted) "100% Completado" else (if (match?.isEnrolled == true) "Inscrito" else match?.badge)
        )
    }
}

fun List<Course>.filterOutInduction(): List<Course> {
    return this.filter { course ->
        val name = course.fullname.orEmpty().lowercase()
        val code = course.shortname.orEmpty().lowercase()
        val slug = course.slug.orEmpty().lowercase()
        !name.contains("induccion") &&
                !name.contains("inducción") &&
                !name.contains("induction") &&
                !code.contains("induc") &&
                !slug.contains("induc")
    }
}

data class CourseModule(
    val id: Int = 0,
    val name: String? = "",
    val modname: String? = "resource",
    val completed: Boolean = false
)

data class CourseContent(
    val id: Int = 0,
    val name: String? = "",
    val summary: String? = "",
    val modules: List<CourseModule> = emptyList()
)

data class GradeItem(
    val id: Int = 0,
    val name: String? = "",
    val grade: String? = "0.0",
    val maxGrade: String? = "10.0",
    val feedback: String? = "",
    val status: String? = "Calificado"
)

// --- Tipos de Actividad Interactiva ---
enum class ActivityType {
    LESSON, LAB, QUIZ, ASSIGNMENT
}

data class ActivityItem(
    val id: String,
    val courseId: Int,
    val title: String,
    val duration: String = "20 min",
    val type: ActivityType = ActivityType.LESSON,
    val summary: String = "",
    val content: List<String> = emptyList(),
    val keyPoints: List<String> = emptyList(),
    val codeTitle: String? = null,
    val codeSnippet: String? = null,
    val quizQuestion: String? = null,
    val quizOptions: List<String> = emptyList(),
    val correctIndex: Int = 0,
    val explanation: String? = null,
    var isCompleted: Boolean = false,
    var studentSubmission: String? = null,
    var gradeResult: String? = null
)

// --- Roles de Referencia alineados con NestJS ---
enum class DemoRole(
    val label: String,
    val emoji: String,
    val username: String,
    val defaultPassword: String,
    val firstName: String,
    val lastName: String,
    val roleTitle: String,
    val moodleUserId: Int,
    val icon: ImageVector
) {
    ESTUDIANTE(
        label = "Estudiante",
        emoji = "🎓",
        username = "20260001@iinicia.org",
        defaultPassword = "Alumno2026!",
        firstName = "Emma",
        lastName = "Hart",
        roleTitle = "ESTUDIANTE",
        moodleUserId = 8,
        icon = Icons.Default.School
    ),
    PROFESOR(
        label = "Profesor",
        emoji = "👨‍🏫",
        username = "profesor@iinicia.org",
        defaultPassword = "Profesor2026!",
        firstName = "Dr. Alejandro",
        lastName = "Mendoza",
        roleTitle = "PROFESOR",
        moodleUserId = 7,
        icon = Icons.Default.CoPresent
    ),
    COORDINADOR(
        label = "Coordinador",
        emoji = "📋",
        username = "admin@iinicia.org",
        defaultPassword = "Admin2026!",
        firstName = "Dirección",
        lastName = "Académica",
        roleTitle = "ADMIN_ACADEMICO",
        moodleUserId = 2,
        icon = Icons.AutoMirrored.Filled.Assignment
    )
}

// --- Catálogo de Cursos Base (2 Cursos Únicamente) ---
val defaultCoursesList = listOf(
    Course(
        id = 1,
        fullname = "Base de Datos",
        shortname = "BD-101",
        progress = 100,
        completed = true,
        instructor = "Dr. Alejandro Mendoza",
        nextActivity = "Curso 100% Completado ✓",
        isEnrolled = true,
        duration = "20 Horas",
        level = "Principiante a Intermedio",
        category = "Cursos",
        badge = "100% Completado"
    ),
    Course(
        id = 2,
        fullname = "Inter Comunicaciones",
        shortname = "IC-102",
        progress = 0,
        completed = false,
        instructor = "Dra. Laura Morales",
        nextActivity = "2.1 Lectura: Modelo OSI",
        isEnrolled = true,
        duration = "20 Horas",
        level = "Intermedio",
        category = "Cursos",
        badge = "Inscrito"
    )
)

// --- Actividades Reales de Moodle / Web Plataforma ---
val sampleCourseActivities = listOf(
    // Base de Datos (Completadas al 100%)
    ActivityItem(
        id = "act-bd-1",
        courseId = 1,
        title = "1.1 Lectura: Modelo Entidad-Relación y Tablas SQL",
        duration = "25 min",
        type = ActivityType.LESSON,
        summary = "Organización de tablas (entidades), columnas (atributos), filas (registros) y claves primarias/foráneas.",
        content = listOf(
            "Una Base de Datos Relacional estructura la información en tablas conectadas mediante llaves primarias (PK) y foráneas (FK).",
            "Cada tabla representa una entidad del mundo real (ej. Estudiante, Curso, Inscripción).",
            "La normalización (1FN, 2FN, 3FN) asegura que no exista redundancia innecesaria y garantiza la integridad de los datos."
        ),
        keyPoints = listOf(
            "PK (Llave Primaria): Identificador único de cada registro.",
            "FK (Llave Foránea): Campo que vincula con la PK de otra tabla.",
            "Normalización: Eliminación de redundancia e inconsistencias."
        ),
        codeTitle = "Sentencias DDL en SQL:",
        codeSnippet = """CREATE TABLE estudiantes (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(120) UNIQUE NOT NULL
);""",
        isCompleted = true
    ),
    ActivityItem(
        id = "act-bd-2",
        courseId = 1,
        title = "1.2 Taller Práctico: Editor de Consultas SQL (JOIN)",
        duration = "30 min",
        type = ActivityType.LAB,
        summary = "Escribe y ejecuta consultas relacionales utilizando INNER JOIN.",
        codeTitle = "Consola SQL Interactiva:",
        codeSnippet = "SELECT e.nombre, i.curso FROM estudiantes e INNER JOIN inscripciones i ON e.id = i.estudiante_id;",
        isCompleted = true
    ),
    ActivityItem(
        id = "act-bd-3",
        courseId = 1,
        title = "1.3 Evaluacion: Normalización de Bases de Datos",
        duration = "15 min",
        type = ActivityType.QUIZ,
        summary = "Cuestionario de opción múltiple sobre la Tercera Forma Normal (3FN).",
        quizQuestion = "¿Cuál es el objetivo principal de aplicar la Tercera Forma Normal (3FN) en un esquema relacional?",
        quizOptions = listOf(
            "Eliminar dependencias transitivas entre atributos no clave",
            "Duplicar datos para acelerar las lecturas de base de datos",
            "Convertir todas las columnas de la tabla en llaves primarias"
        ),
        correctIndex = 0,
        explanation = "La 3FN exige que todo atributo no clave dependa directa e inequívocamente de la llave primaria, eliminando dependencias transitivas.",
        isCompleted = true,
        gradeResult = "10.0 / 10.0"
    ),
    ActivityItem(
        id = "act-bd-4",
        courseId = 1,
        title = "1.4 Entrega de Proyecto: Diagrama ER y Script SQL",
        duration = "Viernes 23:59",
        type = ActivityType.ASSIGNMENT,
        summary = "Sube el enlace a tu repositorio GitHub o adjunta tu respuesta escrita del script DDL.",
        isCompleted = true,
        studentSubmission = "https://github.com/usuario/proyecto-bd-final"
    ),

    // Inter Comunicaciones
    ActivityItem(
        id = "act-ic-1",
        courseId = 2,
        title = "2.1 Lectura: Capas del Modelo OSI y Protocolos TCP/IP",
        duration = "20 min",
        type = ActivityType.LESSON,
        summary = "Fundamentos de transmisión de paquetes, direccionamiento IP y puertos.",
        content = listOf(
            "El modelo OSI divide la comunicación de red en 7 capas conceptuales desde la Física hasta la de Aplicación.",
            "El protocolo HTTP/HTTPS opera en la Capa 7 (Aplicación), mientras que TCP opera en la Capa 4 (Transporte)."
        ),
        keyPoints = listOf(
            "Capa 7 Aplicación: HTTP, HTTPS, FTP, DNS.",
            "Capa 4 Transporte: TCP (orientado a conexión) y UDP (sin conexión)."
        )
    ),
    ActivityItem(
        id = "act-ic-2",
        courseId = 2,
        title = "2.2 Evaluación: Protocolos de Red y Sockets",
        duration = "15 min",
        type = ActivityType.QUIZ,
        summary = "Evaluación de conocimientos sobre el modelo OSI y puertos de red.",
        quizQuestion = "¿En qué capa del modelo OSI opera el protocolo HTTP/HTTPS?",
        quizOptions = listOf(
            "Capa de Aplicación (Capa 7)",
            "Capa de Transporte (Capa 4)",
            "Capa de Red (Capa 3)"
        ),
        correctIndex = 0,
        explanation = "HTTP/HTTPS es un protocolo de nivel de aplicación que intercambia datos de hipertexto en la Capa 7."
    )
)
