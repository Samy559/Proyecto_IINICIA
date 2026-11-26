package com.example.iiniciamobile.ui.screens

import android.widget.Toast
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.iiniciamobile.data.model.Course
import com.example.iiniciamobile.data.model.UserData
import com.example.iiniciamobile.ui.components.CourseCardItem
import com.example.iiniciamobile.ui.components.ErrorNoticeCard
import com.example.iiniciamobile.ui.components.ShimmerLoadingList
import com.example.iiniciamobile.ui.theme.*

enum class CourseFilterTab(val label: String) {
    TODOS("Todos"),
    INSCRITOS("🎓 Inscritos"),
    DISPONIBLES("✨ Disponibles")
}

@Composable
fun CoursesScreen(
    user: UserData,
    courses: List<Course>,
    isLoading: Boolean,
    errorMessage: String = "",
    onRetry: () -> Unit = {},
    onSelectCourse: (Course) -> Unit,
    onEnrollCourse: (Course) -> Unit = {}
) {
    val context = LocalContext.current
    var searchQuery by remember { mutableStateOf("") }
    var selectedFilterTab by remember { mutableStateOf(CourseFilterTab.TODOS) }

    val enrolledCount = remember(courses) { courses.count { it.isEnrolled } }
    val availableCount = remember(courses) { courses.count { !it.isEnrolled } }

    val filteredCourses = remember(courses, searchQuery, selectedFilterTab) {
        courses.filter { course ->
            val matchesTab = when (selectedFilterTab) {
                CourseFilterTab.TODOS -> true
                CourseFilterTab.INSCRITOS -> course.isEnrolled
                CourseFilterTab.DISPONIBLES -> !course.isEnrolled
            }
            val fullName = course.fullname.orEmpty()
            val shortName = course.shortname.orEmpty()
            val category = course.category.orEmpty()
            val matchesSearch = fullName.contains(searchQuery, ignoreCase = true) ||
                    shortName.contains(searchQuery, ignoreCase = true) ||
                    category.contains(searchQuery, ignoreCase = true)

            matchesTab && matchesSearch
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 16.dp)
    ) {
        Text(
            text = "Catálogo de Cursos",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = TextPrimary,
            fontStyle = FontStyle.Italic
        )
        Text(
            text = "Módulos Moodle: $enrolledCount inscritos • $availableCount disponibles",
            fontSize = 12.sp,
            color = TextSecondary,
            fontStyle = FontStyle.Italic
        )

        Spacer(modifier = Modifier.height(12.dp))

        // Pestañas de Filtro (Todos / Inscritos / Disponibles)
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            items(CourseFilterTab.entries) { tab ->
                val isSelected = selectedFilterTab == tab
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = if (isSelected) Color(0xFF132D52) else DarkSurface,
                    border = androidx.compose.foundation.BorderStroke(
                        1.dp,
                        if (isSelected) AccentCyan else DarkCardBorder
                    ),
                    modifier = Modifier.clickable { selectedFilterTab = tab }
                ) {
                    Text(
                        text = tab.label,
                        color = if (isSelected) AccentCyan else TextSecondary,
                        fontSize = 12.sp,
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Campo de Búsqueda
        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            placeholder = { Text("Buscar por curso, código o categoría...", color = TextSecondary, fontStyle = FontStyle.Italic, fontSize = 13.sp) },
            leadingIcon = { Icon(Icons.Default.Search, contentDescription = "Buscar", tint = TextSecondary) },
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

        Spacer(modifier = Modifier.height(16.dp))

        if (isLoading) {
            ShimmerLoadingList()
        } else if (errorMessage.isNotEmpty()) {
            ErrorNoticeCard(message = errorMessage, onRetry = onRetry)
        } else if (filteredCourses.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("No se encontraron materias en esta categoría.", color = TextSecondary, fontStyle = FontStyle.Italic)
            }
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(filteredCourses) { course ->
                    CourseCardItem(
                        course = course,
                        onClick = {
                            if (course.isEnrolled) {
                                onSelectCourse(course)
                            } else {
                                onEnrollCourse(course)
                                Toast.makeText(context, "¡Inscripción exitosa en ${course.fullname}!", Toast.LENGTH_SHORT).show()
                            }
                        },
                        onEnrollClick = { targetCourse ->
                            onEnrollCourse(targetCourse)
                            Toast.makeText(context, "¡Inscripción exitosa en ${targetCourse.fullname}!", Toast.LENGTH_SHORT).show()
                        }
                    )
                }
            }
        }
    }
}
