package com.example.iiniciamobile.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.iiniciamobile.data.model.Course
import com.example.iiniciamobile.data.model.UserData
import com.example.iiniciamobile.ui.components.CourseCardItem
import com.example.iiniciamobile.ui.components.IiniciaLogo
import com.example.iiniciamobile.ui.components.TestimonialCardItem
import com.example.iiniciamobile.ui.theme.*
import java.util.Locale

@Composable
fun HomeScreen(
    user: UserData,
    courses: List<Course>,
    onSelectCourse: (Course) -> Unit,
    onGoToCourses: () -> Unit
) {
    val enrolledCourses = remember(courses) { courses.filter { it.isEnrolled } }
    val activeCoursesCount = enrolledCourses.size
    val pendingTasksCount = remember(enrolledCourses) {
        enrolledCourses.count { it.realProgress < 100 }
    }
    val averageGradeFormatted = remember(enrolledCourses) {
        if (enrolledCourses.isNotEmpty()) {
            val avg = enrolledCourses.map { c ->
                val p = c.realProgress
                if (p > 0) (p / 10.0) else 10.0
            }.average()
            String.format(Locale.US, "%.1f", avg)
        } else {
            "10.0"
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        contentPadding = PaddingValues(vertical = 16.dp)
    ) {
        // Tarjeta de Bienvenida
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
                        Column {
                            Text("¡Hola de nuevo!", color = TextSecondary, fontSize = 12.sp, fontStyle = FontStyle.Italic)
                            Text(
                                text = user.fullName,
                                color = TextPrimary,
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold,
                                fontStyle = FontStyle.Italic
                            )
                        }
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = Color(0xFF0D2818),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF166534))
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(6.dp)
                                        .clip(CircleShape)
                                        .background(StatusGreen)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("En línea", color = StatusGreen, fontSize = 11.sp, fontWeight = FontWeight.Medium)
                            }
                        }
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = Color(0xFF0F2342),
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF1E3A5F))
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("🎓 ", fontSize = 12.sp)
                            Text(
                                text = "${user.role.ifBlank { "Estudiante" }} · Moodle Conectado",
                                color = AccentBlue,
                                fontSize = 12.sp,
                                fontStyle = FontStyle.Italic
                            )
                        }
                    }
                }
            }
        }

        // Hero Banner LMS
        item {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = DarkSurface,
                border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    IiniciaLogo(showSub = true)
                    Spacer(modifier = Modifier.height(16.dp))
                    Text(
                        text = "UNIVERSIDAD IINICIA",
                        fontSize = 22.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = TextPrimary,
                        fontStyle = FontStyle.Italic,
                        letterSpacing = 1.sp
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Tu educación comienza hoy, estés donde estés.",
                        fontSize = 14.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = AccentBlue,
                        fontStyle = FontStyle.Italic,
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "El conocimiento que transforma tu vida está a tu alcance, en todo momento.",
                        fontSize = 12.sp,
                        color = TextSecondary,
                        fontStyle = FontStyle.Italic,
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    Button(
                        onClick = onGoToCourses,
                        modifier = Modifier
                            .fillMaxWidth(0.85f)
                            .height(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(
                                Brush.horizontalGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                            ),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                        contentPadding = PaddingValues(0.dp)
                    ) {
                        Text(
                            "COMIENZA AHORA",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            fontStyle = FontStyle.Italic,
                            color = Color.White
                        )
                    }
                }
            }
        }

        // Fila de Estadísticas Calculadas en Tiempo Real
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = DarkSurface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                    modifier = Modifier
                        .weight(1f)
                        .clickable { onGoToCourses() }
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("📚 ", fontSize = 14.sp)
                            Text("$activeCoursesCount", color = AccentCyan, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                        }
                        Spacer(modifier = Modifier.height(2.dp))
                        Text("Cursos Activos", color = TextSecondary, fontSize = 11.sp, fontStyle = FontStyle.Italic)
                    }
                }

                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = DarkSurface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                    modifier = Modifier.weight(1f)
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("⏳ ", fontSize = 14.sp)
                            Text("$pendingTasksCount", color = AccentCyan, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                        }
                        Spacer(modifier = Modifier.height(2.dp))
                        Text("Pendientes", color = TextSecondary, fontSize = 11.sp, fontStyle = FontStyle.Italic)
                    }
                }

                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = DarkSurface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                    modifier = Modifier.weight(1f)
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("⭐ ", fontSize = 14.sp)
                            Text(averageGradeFormatted, color = AccentCyan, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                        }
                        Spacer(modifier = Modifier.height(2.dp))
                        Text("Promedio", color = TextSecondary, fontSize = 11.sp, fontStyle = FontStyle.Italic)
                    }
                }
            }
        }

        // Cursos Recientes de Moodle
        if (enrolledCourses.isNotEmpty()) {
            item {
                Column {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "Tus Cursos de Moodle",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary,
                            fontStyle = FontStyle.Italic
                        )
                        Text(
                            "Ver catálogo →",
                            fontSize = 12.sp,
                            color = AccentCyan,
                            fontStyle = FontStyle.Italic,
                            modifier = Modifier.clickable { onGoToCourses() }
                        )
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        enrolledCourses.take(2).forEach { course ->
                            CourseCardItem(course = course, onClick = { onSelectCourse(course) })
                        }
                    }
                }
            }
        }

        // Sección de Testimonios
        item {
            Column(modifier = Modifier.padding(top = 8.dp)) {
                Text(
                    text = "Contamos con la confianza de miles de estudiantes y tutores",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = TextPrimary,
                    fontStyle = FontStyle.Italic,
                    textAlign = TextAlign.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 12.dp)
                )

                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = DarkSurface,
                    border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 12.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "4.8",
                            fontSize = 32.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = TextPrimary
                        )
                        Spacer(modifier = Modifier.width(16.dp))
                        Column {
                            Text("⭐⭐⭐⭐⭐", fontSize = 14.sp)
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                "Google Reviews · 2,394 valoraciones",
                                color = TextSecondary,
                                fontSize = 11.sp,
                                fontStyle = FontStyle.Italic
                            )
                        }
                    }
                }

                TestimonialCardItem(
                    name = "Emma Hart",
                    avatarEmoji = "🎓",
                    comment = "\"Estudiar en IINICIA ha sido una excelente decisión. La flexibilidad y el apoyo constante hacen que realmente valga la pena. La recomiendo totalmente.\""
                )

                Spacer(modifier = Modifier.height(10.dp))

                TestimonialCardItem(
                    name = "Samuel",
                    avatarEmoji = "🎓",
                    comment = "\"Estudiar en IINICIA me permitió organizar mis horarios de trabajo y estudio sin estrés. Los tutores siempre están atentos a resolver dudas.\""
                )
            }
        }
    }
}
