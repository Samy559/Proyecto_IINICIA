package com.example.iiniciamobile.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Launch
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.Grade
import androidx.compose.material.icons.filled.Quiz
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.iiniciamobile.data.model.*
import com.example.iiniciamobile.data.network.NetworkModule
import com.example.iiniciamobile.ui.theme.*
import kotlinx.coroutines.launch

@Composable
fun CourseDetailScreen(
    user: UserData,
    course: Course,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()
    val name = course.fullname.orEmpty().ifEmpty { "Detalle del Curso" }
    val shortCode = course.shortname.orEmpty()
    val teacher = course.instructor.orEmpty().ifEmpty { "Docente de Moodle" }
    var currentProgress by remember(course) { mutableIntStateOf(course.realProgress) }
    val safeProgress = (currentProgress / 100f).coerceIn(0f, 1f)

    var contents by remember { mutableStateOf<List<CourseContent>>(emptyList()) }
    var grades by remember { mutableStateOf<List<GradeItem>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }

    var activeActivity by remember { mutableStateOf<ActivityItem?>(null) }
    var refreshActivitiesTrigger by remember { mutableIntStateOf(0) }
    val courseActivities = remember(course.id, user.email, refreshActivitiesTrigger) {
        val matches = sampleCourseActivities.filter { it.courseId == course.id }
        val rawActs = if (matches.isNotEmpty()) matches else sampleCourseActivities
        rawActs.map { act ->
            act.copy(isCompleted = UserProgressRepository.isActivityCompleted(user.email, act.id))
        }
    }

    LaunchedEffect(course.id) {
        coroutineScope.launch {
            isLoading = true
            try {
                contents = NetworkModule.getCourseContents(course.id)
            } catch (_: Throwable) {
                contents = emptyList()
            }
            try {
                grades = NetworkModule.getCourseGrades(course.id, user.moodleUserId)
            } catch (_: Throwable) {
                grades = emptyList()
            }
            isLoading = false
        }
    }

    if (activeActivity != null) {
        ActivityRunnerScreen(
            activity = activeActivity!!,
            onBack = { activeActivity = null },
            onCompleteActivity = { completed ->
                UserProgressRepository.markActivityCompleted(user.email, completed.id)
                refreshActivitiesTrigger++
                currentProgress = UserProgressRepository.getCourseProgressForUser(user.email, course.id)
                activeActivity = null
            }
        )
    } else {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(DarkBackground)
        ) {
            // Top Bar
            Surface(
                color = DarkSurface,
                modifier = Modifier.fillMaxWidth(),
                border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(onClick = onBack) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = "Volver",
                            tint = Color.White
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    Column {
                        Text(
                            text = name,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = if (shortCode.isNotEmpty()) "Código: $shortCode" else "Módulo de Aprendizaje LMS",
                            fontSize = 12.sp,
                            color = TextSecondary
                        )
                    }
                }
            }

            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // Header Banner Card
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = DarkSurface,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = name,
                                    fontSize = 18.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary,
                                    modifier = Modifier.weight(1f)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = Color(0xFF0F2342),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, AccentCyan)
                                ) {
                                    Text(
                                        text = "$currentProgress%",
                                        color = AccentCyan,
                                        fontSize = 14.sp,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = "Profesor: $teacher",
                                fontSize = 13.sp,
                                color = TextSecondary,
                                fontStyle = FontStyle.Italic
                            )

                            Spacer(modifier = Modifier.height(12.dp))
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(8.dp)
                                    .clip(RoundedCornerShape(4.dp))
                                    .background(Color(0xFF1E293B))
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth(safeProgress)
                                        .fillMaxHeight()
                                        .clip(RoundedCornerShape(4.dp))
                                        .background(
                                            Brush.horizontalGradient(listOf(AccentCyan, AccentPurple))
                                        )
                                )
                            }
                        }
                    }
                }

                // Sección Actividades Ejecutables del Curso (Realizar en la App)
                item {
                    Text(
                        text = "Actividades e Interacciones del Curso (Toca para realizar)",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary,
                        fontStyle = FontStyle.Italic
                    )
                }

                items(courseActivities) { act ->
                    InteractiveActivityCardItem(
                        activity = act,
                        onClick = { activeActivity = act }
                    )
                }

                // Sección Calificaciones del Estudiante (GET /api/courses/{id}/grades)
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = DarkSurface,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Grade, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(20.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "Calificaciones del Estudiante",
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary,
                                    fontStyle = FontStyle.Italic
                                )
                            }
                            Spacer(modifier = Modifier.height(12.dp))

                            if (grades.isEmpty()) {
                                GradeCardRow(
                                    title = "Examen de Evaluación Parcial",
                                    score = "9.5 / 10",
                                    status = "Calificado",
                                    statusColor = StatusGreen
                                )
                                Spacer(modifier = Modifier.height(10.dp))
                                GradeCardRow(
                                    title = course.nextActivity.orEmpty().ifEmpty { "Entrega Proyecto Final" },
                                    score = "Pendiente",
                                    status = "En revisión",
                                    statusColor = Color(0xFFEAB308)
                                )
                            } else {
                                grades.forEach { g ->
                                    GradeCardRow(
                                        title = g.name.orEmpty().ifEmpty { "Evaluación" },
                                        score = "${g.grade} / ${g.maxGrade}",
                                        status = g.status.orEmpty().ifEmpty { "Calificado" },
                                        statusColor = StatusGreen
                                    )
                                    Spacer(modifier = Modifier.height(8.dp))
                                }
                            }
                        }
                    }
                }

                // Sección Contenidos Adicionales (GET /api/courses/{id}/contents)
                if (contents.isNotEmpty()) {
                    item {
                        Text(
                            text = "Temas Registrados en Moodle",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary,
                            fontStyle = FontStyle.Italic
                        )
                    }

                    items(contents) { content ->
                        ModuleTopicCard(
                            title = content.name.orEmpty().ifEmpty { "Unidad de Aprendizaje" },
                            subtitle = content.summary.orEmpty().ifEmpty { "Materiales y actividades de Moodle Web" },
                            status = "${content.modules.size} Materiales",
                            statusColor = AccentCyan
                        )
                    }
                }

                // Botón Abrir Web Moodle
                item {
                    Spacer(modifier = Modifier.height(4.dp))
                    Button(
                        onClick = {
                            val moodleUrl = "http://localhost:3000/courses/${course.id}"
                            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(moodleUrl))
                            try {
                                context.startActivity(intent)
                            } catch (_: Throwable) {
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(
                                Brush.horizontalGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                            ),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent)
                    ) {
                        Icon(Icons.AutoMirrored.Filled.Launch, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("Abrir Curso en Moodle Web (Puerto 3000)", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    }
                }
            }
        }
    }
}

@Composable
fun InteractiveActivityCardItem(activity: ActivityItem, onClick: () -> Unit) {
    val (icon, typeColor) = when (activity.type) {
        ActivityType.LESSON -> Pair(Icons.Default.Book, AccentCyan)
        ActivityType.QUIZ -> Pair(Icons.Default.Quiz, Color(0xFFEAB308))
        ActivityType.LAB -> Pair(Icons.Default.Code, AccentBlue)
        ActivityType.ASSIGNMENT -> Pair(Icons.Default.CheckCircle, StatusGreen)
    }

    Surface(
        shape = RoundedCornerShape(12.dp),
        color = DarkSurface,
        border = androidx.compose.foundation.BorderStroke(
            1.dp,
            if (activity.isCompleted) StatusGreen else DarkCardBorder
        ),
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(typeColor.copy(alpha = 0.15f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = typeColor, modifier = Modifier.size(22.dp))
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = activity.title,
                    color = TextPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = activity.summary.ifEmpty { "Toca para abrir y realizar actividad" },
                    color = TextSecondary,
                    fontSize = 11.sp,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Spacer(modifier = Modifier.width(8.dp))
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = if (activity.isCompleted) StatusGreen.copy(alpha = 0.2f) else typeColor.copy(alpha = 0.15f),
                border = androidx.compose.foundation.BorderStroke(
                    1.dp,
                    if (activity.isCompleted) StatusGreen else typeColor
                )
            ) {
                Text(
                    text = if (activity.isCompleted) "✓ Hecho" else "Realizar →",
                    color = if (activity.isCompleted) StatusGreen else typeColor,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                )
            }
        }
    }
}

@Composable
fun GradeCardRow(title: String, score: String, status: String, statusColor: Color) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = Color(0xFF0F1B33),
        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(Icons.Default.CheckCircle, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(20.dp))
            Spacer(modifier = Modifier.width(10.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(title, color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                Text("Nota: $score", color = TextSecondary, fontSize = 11.sp)
            }
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = statusColor.copy(alpha = 0.15f),
                border = androidx.compose.foundation.BorderStroke(1.dp, statusColor)
            ) {
                Text(
                    text = status,
                    color = statusColor,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                )
            }
        }
    }
}

@Composable
fun ModuleTopicCard(title: String, subtitle: String, status: String, statusColor: Color) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = DarkSurface,
        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(Icons.Default.Book, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(22.dp))
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(title, color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                Spacer(modifier = Modifier.height(2.dp))
                Text(subtitle, color = TextSecondary, fontSize = 11.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
            Spacer(modifier = Modifier.width(6.dp))
            Text(status, color = statusColor, fontSize = 11.sp, fontWeight = FontWeight.Bold)
        }
    }
}
