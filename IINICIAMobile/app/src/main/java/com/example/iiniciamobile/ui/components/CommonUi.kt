package com.example.iiniciamobile.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.iiniciamobile.data.model.Course
import com.example.iiniciamobile.ui.theme.*

enum class NavigationTab(val title: String, val icon: ImageVector) {
    INICIO("Inicio", Icons.Default.Bolt),
    CURSOS("Cursos", Icons.AutoMirrored.Filled.MenuBook),
    CHAT("Chat", Icons.Default.ChatBubble),
    PERFIL("Perfil", Icons.Default.Person)
}

@Composable
fun IiniciaLogo(modifier: Modifier = Modifier, showSub: Boolean = true) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = modifier
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            Canvas(modifier = Modifier.size(38.dp)) {
                val circleRadius = size.width / 4f
                val strokeWidth = 5.dp.toPx()
                drawCircle(
                    color = Color(0xFF00A3FF),
                    radius = circleRadius,
                    center = Offset(size.width * 0.36f, size.height * 0.5f),
                    style = Stroke(width = strokeWidth)
                )
                drawCircle(
                    color = Color(0xFF38BDF8),
                    radius = circleRadius,
                    center = Offset(size.width * 0.64f, size.height * 0.5f),
                    style = Stroke(width = strokeWidth)
                )
                drawCircle(
                    color = Color.White,
                    radius = strokeWidth * 0.7f,
                    center = Offset(size.width * 0.36f, (size.height * 0.5f) - circleRadius)
                )
            }
            Spacer(modifier = Modifier.width(6.dp))
            Row(verticalAlignment = Alignment.Bottom) {
                Text(
                    text = "2",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    fontStyle = FontStyle.Italic,
                    modifier = Modifier.padding(bottom = 6.dp)
                )
                Text(
                    text = "iINICIA",
                    fontSize = 28.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color.White,
                    fontStyle = FontStyle.Italic,
                    letterSpacing = 1.sp
                )
            }
        }
        if (showSub) {
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = "Instituto de Innovación\ny Ciencias Aplicadas",
                fontSize = 11.sp,
                color = TextSecondary,
                fontStyle = FontStyle.Italic,
                textAlign = TextAlign.Center,
                lineHeight = 14.sp
            )
        }
    }
}

@Composable
fun MainTopHeader() {
    Surface(
        color = DarkBackground,
        modifier = Modifier.fillMaxWidth(),
        border = androidx.compose.foundation.BorderStroke(0.5.dp, DarkCardBorder)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Canvas(modifier = Modifier.size(28.dp)) {
                    val circleRadius = size.width / 4f
                    val strokeWidth = 3.5.dp.toPx()
                    drawCircle(
                        color = Color(0xFF00A3FF),
                        radius = circleRadius,
                        center = Offset(size.width * 0.36f, size.height * 0.5f),
                        style = Stroke(width = strokeWidth)
                    )
                    drawCircle(
                        color = Color(0xFF38BDF8),
                        radius = circleRadius,
                        center = Offset(size.width * 0.64f, size.height * 0.5f),
                        style = Stroke(width = strokeWidth)
                    )
                }
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "2iINICIA",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color.White,
                    fontStyle = FontStyle.Italic
                )
            }

            Box(contentAlignment = Alignment.TopEnd) {
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(DarkSurface)
                        .border(1.dp, DarkCardBorder, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        Icons.Default.Notifications,
                        contentDescription = "Notificaciones",
                        tint = Color.White,
                        modifier = Modifier.size(20.dp)
                    )
                }
                Box(
                    modifier = Modifier
                        .offset(x = 4.dp, y = (-2).dp)
                        .size(16.dp)
                        .clip(CircleShape)
                        .background(AccentCyan),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        "3",
                        color = Color.White,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

@Composable
fun MainBottomNavBar(
    selectedTab: NavigationTab,
    onTabSelected: (NavigationTab) -> Unit
) {
    Surface(
        color = DarkBackground,
        modifier = Modifier.fillMaxWidth(),
        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceAround,
            verticalAlignment = Alignment.CenterVertically
        ) {
            NavigationTab.entries.forEach { tab ->
                val isSelected = selectedTab == tab
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.clickable { onTabSelected(tab) }
                ) {
                    Icon(
                        imageVector = tab.icon,
                        contentDescription = tab.title,
                        tint = if (isSelected) AccentCyan else TextSecondary,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = tab.title,
                        fontSize = 11.sp,
                        fontStyle = FontStyle.Italic,
                        color = if (isSelected) AccentBlue else TextSecondary,
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                    )
                    if (isSelected) {
                        Spacer(modifier = Modifier.height(2.dp))
                        Box(
                            modifier = Modifier
                                .size(4.dp)
                                .clip(CircleShape)
                                .background(AccentCyan)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun CourseCardItem(
    course: Course,
    onClick: () -> Unit = {},
    onEnrollClick: (Course) -> Unit = {}
) {
    val name = course.fullname.orEmpty().ifEmpty { "Curso Sin Nombre" }
    val shortCode = course.shortname.orEmpty()
    val teacher = course.instructor.orEmpty()
    val nextAct = course.nextActivity.orEmpty()
    val progress = course.progress
    val safeProgress = (progress / 100f).coerceIn(0f, 1f)
    val isEnrolled = course.isEnrolled

    Surface(
        shape = RoundedCornerShape(16.dp),
        color = DarkSurface,
        border = androidx.compose.foundation.BorderStroke(
            1.dp,
            if (isEnrolled) DarkCardBorder else AccentCyan.copy(alpha = 0.5f)
        ),
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Fila Insignia y Título
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = if (isEnrolled) Color(0xFF0D2818) else Color(0xFF102A45),
                    border = androidx.compose.foundation.BorderStroke(
                        1.dp,
                        if (isEnrolled) StatusGreen else AccentCyan
                    )
                ) {
                    Text(
                        text = if (isEnrolled) "🎓 Inscrito" else "✨ Disponible",
                        color = if (isEnrolled) StatusGreen else AccentCyan,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                    )
                }

                if (course.badge.orEmpty().isNotEmpty()) {
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = Color(0xFF1E1B4B),
                        border = androidx.compose.foundation.BorderStroke(1.dp, AccentPurple)
                    ) {
                        Text(
                            text = course.badge.orEmpty(),
                            color = AccentPurple,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = name,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = TextPrimary,
                    fontStyle = FontStyle.Italic,
                    modifier = Modifier.weight(1f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (isEnrolled && progress > 0) {
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "$progress%",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = AccentBlue,
                        fontStyle = FontStyle.Italic
                    )
                }
            }

            val subtitle = listOf(shortCode, teacher).filter { it.isNotBlank() }.joinToString(" · ")
            if (subtitle.isNotEmpty()) {
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = subtitle,
                    fontSize = 12.sp,
                    color = TextSecondary,
                    fontStyle = FontStyle.Italic
                )
            }

            // Chips de Duración y Nivel
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = RoundedCornerShape(6.dp),
                    color = Color(0xFF0F2342)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Default.AccessTime, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(12.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(course.duration.orEmpty().ifEmpty { "20 Horas" }, color = AccentBlue, fontSize = 10.sp)
                    }
                }

                Surface(
                    shape = RoundedCornerShape(6.dp),
                    color = Color(0xFF1E293B)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Default.BarChart, contentDescription = null, tint = TextSecondary, modifier = Modifier.size(12.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(course.level.orEmpty().ifEmpty { "Intermedio" }, color = TextSecondary, fontSize = 10.sp)
                    }
                }
            }

            // Barra de Progreso (Solo si está inscrito)
            if (isEnrolled) {
                Spacer(modifier = Modifier.height(12.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(7.dp)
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

                if (nextAct.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Próxima actividad:", color = TextSecondary, fontSize = 11.sp, fontStyle = FontStyle.Italic)
                        Text(nextAct, color = AccentCyan, fontSize = 11.sp, fontStyle = FontStyle.Italic, fontWeight = FontWeight.Medium)
                    }
                }
            } else {
                // Botón de Inscripción para Cursos Disponibles
                Spacer(modifier = Modifier.height(12.dp))
                Button(
                    onClick = { onEnrollClick(course) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(42.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(
                            Brush.horizontalGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                        ),
                    colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                    contentPadding = PaddingValues(0.dp)
                ) {
                    Icon(Icons.Default.AddCircle, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Inscribirse en Moodle", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color.White)
                }
            }
        }
    }
}

@Composable
fun ShimmerLoadingList() {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        repeat(3) {
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = DarkSurface,
                border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(90.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(16.dp),
                    contentAlignment = Alignment.Center
                ) {
                    CircularProgressIndicator(color = AccentCyan, modifier = Modifier.size(24.dp))
                }
            }
        }
    }
}

@Composable
fun ErrorNoticeCard(message: String, onRetry: () -> Unit) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = Color(0xFF3F1D1D),
        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF991B1B)),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(Icons.Default.ErrorOutline, contentDescription = null, tint = Color(0xFFFCA5A5), modifier = Modifier.size(32.dp))
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = message,
                color = Color(0xFFFCA5A5),
                fontSize = 13.sp,
                textAlign = TextAlign.Center,
                fontStyle = FontStyle.Italic
            )
            Spacer(modifier = Modifier.height(12.dp))
            Button(
                onClick = onRetry,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF991B1B))
            ) {
                Text("Reintentar conexión", color = Color.White, fontSize = 12.sp)
            }
        }
    }
}

@Composable
fun TestimonialCardItem(name: String, avatarEmoji: String, comment: String) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = DarkSurface,
        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(Color(0xFF0F2342)),
                    contentAlignment = Alignment.Center
                ) {
                    Text(avatarEmoji, fontSize = 18.sp)
                }
                Spacer(modifier = Modifier.width(10.dp))
                Column {
                    Text(name, color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold, fontStyle = FontStyle.Italic)
                    Text("⭐⭐⭐⭐⭐", fontSize = 11.sp)
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                comment,
                color = TextSecondary,
                fontSize = 12.sp,
                fontStyle = FontStyle.Italic,
                lineHeight = 16.sp
            )
        }
    }
}

@Composable
fun ProfileInfoTileItem(icon: ImageVector, title: String, subtitle: String) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = DarkSurface,
        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(Color(0xFF0F2342)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(20.dp))
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column {
                Text(title, color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold, fontStyle = FontStyle.Italic)
                Spacer(modifier = Modifier.height(2.dp))
                Text(subtitle, color = TextSecondary, fontSize = 12.sp, fontStyle = FontStyle.Italic)
            }
        }
    }
}
