package com.example.iiniciamobile.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Quiz
import androidx.compose.material3.*
import androidx.compose.runtime.*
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
import com.example.iiniciamobile.data.model.ActivityItem
import com.example.iiniciamobile.data.model.ActivityType
import com.example.iiniciamobile.ui.theme.*

@Composable
fun ActivityRunnerScreen(
    activity: ActivityItem,
    onBack: () -> Unit,
    onCompleteActivity: (ActivityItem) -> Unit
) {
    var isDone by remember { mutableStateOf(activity.isCompleted) }
    var selectedOptionIndex by remember { mutableStateOf(-1) }
    var quizSubmitted by remember { mutableStateOf(false) }
    var quizGrade by remember { mutableStateOf("") }

    var codeText by remember { mutableStateOf(activity.codeSnippet.orEmpty()) }
    var isCodeExecuted by remember { mutableStateOf(false) }

    var submissionText by remember { mutableStateOf(activity.studentSubmission.orEmpty()) }
    var isSubmitted by remember { mutableStateOf(activity.studentSubmission != null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(DarkBackground)
    ) {
        // Top Header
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
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = activity.title,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary,
                        maxLines = 1
                    )
                    Text(
                        text = "Actividad Moodle LMS • ${activity.duration}",
                        fontSize = 11.sp,
                        color = TextSecondary
                    )
                }
                if (isDone || isSubmitted) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = StatusGreen.copy(alpha = 0.15f),
                        border = androidx.compose.foundation.BorderStroke(1.dp, StatusGreen)
                    ) {
                        Text(
                            text = "✓ Completado",
                            color = StatusGreen,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                        )
                    }
                }
            }
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // TIPO 1: LECTURA Y MATERIALES
            if (activity.type == ActivityType.LESSON) {
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = DarkSurface,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Book, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(24.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "Contenido de la Lección",
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary
                                )
                            }

                            Spacer(modifier = Modifier.height(12.dp))
                            Text(
                                text = activity.summary,
                                fontSize = 13.sp,
                                color = AccentBlue,
                                fontStyle = FontStyle.Italic
                            )

                            Spacer(modifier = Modifier.height(12.dp))
                            activity.content.forEach { paragraph ->
                                Text(
                                    text = paragraph,
                                    fontSize = 13.sp,
                                    color = TextPrimary,
                                    lineHeight = 20.sp,
                                    modifier = Modifier.padding(bottom = 10.dp)
                                )
                            }

                            if (activity.keyPoints.isNotEmpty()) {
                                Spacer(modifier = Modifier.height(8.dp))
                                Text(
                                    text = "Puntos Clave:",
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = AccentCyan
                                )
                                Spacer(modifier = Modifier.height(6.dp))
                                activity.keyPoints.forEach { point ->
                                    Row(modifier = Modifier.padding(bottom = 6.dp)) {
                                        Text("• ", color = AccentCyan, fontWeight = FontWeight.Bold)
                                        Text(point, color = TextSecondary, fontSize = 12.sp, lineHeight = 16.sp)
                                    }
                                }
                            }

                            if (!activity.codeSnippet.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(14.dp))
                                Text(
                                    text = activity.codeTitle ?: "Código de Ejemplo:",
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary
                                )
                                Spacer(modifier = Modifier.height(6.dp))
                                Surface(
                                    shape = RoundedCornerShape(10.dp),
                                    color = Color(0xFF070D1B),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF1E293B)),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        text = activity.codeSnippet,
                                        color = Color(0xFF38BDF8),
                                        fontSize = 12.sp,
                                        fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace,
                                        modifier = Modifier.padding(12.dp)
                                    )
                                }
                            }
                        }
                    }
                }

                item {
                    Button(
                        onClick = {
                            isDone = true
                            activity.isCompleted = true
                            onCompleteActivity(activity)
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
                        Icon(Icons.Default.CheckCircle, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = if (isDone) "✓ Lección Completada" else "Marcar Lección como Leída y Completada",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }

            // TIPO 2: CUESTIONARIO Y EVALUACIÓN INTERACTIVA
            if (activity.type == ActivityType.QUIZ) {
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = DarkSurface,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Quiz, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(24.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "Evaluación Moodle LMS",
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary
                                )
                            }

                            Spacer(modifier = Modifier.height(14.dp))
                            Text(
                                text = activity.quizQuestion ?: "Pregunta de Evaluación",
                                fontSize = 15.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = TextPrimary,
                                lineHeight = 22.sp
                            )

                            Spacer(modifier = Modifier.height(16.dp))

                            activity.quizOptions.forEachIndexed { index, optionText ->
                                val isSelected = selectedOptionIndex == index
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (isSelected) Color(0xFF132D52) else DarkBackground,
                                    border = androidx.compose.foundation.BorderStroke(
                                        1.dp,
                                        if (isSelected) AccentCyan else DarkCardBorder
                                    ),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(bottom = 10.dp)
                                        .clickable {
                                            if (!quizSubmitted) {
                                                selectedOptionIndex = index
                                            }
                                        }
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        RadioButton(
                                            selected = isSelected,
                                            onClick = {
                                                if (!quizSubmitted) {
                                                    selectedOptionIndex = index
                                                }
                                            },
                                            colors = RadioButtonDefaults.colors(selectedColor = AccentCyan)
                                        )
                                        Spacer(modifier = Modifier.width(8.dp))
                                        Text(
                                            text = optionText,
                                            color = if (isSelected) AccentCyan else TextPrimary,
                                            fontSize = 13.sp,
                                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                        )
                                    }
                                }
                            }

                            if (quizSubmitted) {
                                Spacer(modifier = Modifier.height(14.dp))
                                val isCorrect = selectedOptionIndex == activity.correctIndex
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (isCorrect) Color(0xFF0D2818) else Color(0xFF3F1D1D),
                                    border = androidx.compose.foundation.BorderStroke(
                                        1.dp,
                                        if (isCorrect) StatusGreen else Color(0xFFEF4444)
                                    ),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.padding(14.dp)) {
                                        Text(
                                            text = if (isCorrect) "¡Respuesta Correcta! Calificación: 10.0 / 10.0" else "Respuesta Incorrecta (Calificación: 0.0 / 10.0)",
                                            color = if (isCorrect) StatusGreen else Color(0xFFFCA5A5),
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.Bold
                                        )
                                        Spacer(modifier = Modifier.height(4.dp))
                                        Text(
                                            text = activity.explanation.orEmpty(),
                                            color = TextSecondary,
                                            fontSize = 12.sp,
                                            lineHeight = 16.sp
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    Button(
                        onClick = {
                            if (selectedOptionIndex != -1) {
                                quizSubmitted = true
                                val isCorrect = selectedOptionIndex == activity.correctIndex
                                quizGrade = if (isCorrect) "10.0 / 10.0" else "0.0 / 10.0"
                                isDone = true
                                activity.isCompleted = true
                                activity.gradeResult = quizGrade
                                onCompleteActivity(activity)
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(
                                Brush.horizontalGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                            ),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                        enabled = selectedOptionIndex != -1
                    ) {
                        Text(
                            text = if (quizSubmitted) "✓ Cuestionario Enviado ($quizGrade)" else "Comprobar y Enviar Respuesta",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }

            // TIPO 3: TALLER DE CÓDIGO INTERACTIVO (LAB)
            if (activity.type == ActivityType.LAB) {
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = DarkSurface,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Code, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(24.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "Laboratorio Práctico de Código",
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary
                                )
                            }

                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = activity.summary,
                                fontSize = 13.sp,
                                color = TextSecondary
                            )

                            Spacer(modifier = Modifier.height(14.dp))
                            Text("Consola / Editor de Código:", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                            Spacer(modifier = Modifier.height(6.dp))

                            OutlinedTextField(
                                value = codeText,
                                onValueChange = { codeText = it },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(130.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedContainerColor = Color(0xFF070D1B),
                                    unfocusedContainerColor = Color(0xFF070D1B),
                                    focusedBorderColor = AccentCyan,
                                    unfocusedBorderColor = DarkCardBorder,
                                    focusedTextColor = Color(0xFF38BDF8),
                                    unfocusedTextColor = Color(0xFF38BDF8)
                                )
                            )

                            Spacer(modifier = Modifier.height(12.dp))

                            Button(
                                onClick = { isCodeExecuted = true },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF132D52)),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Icon(Icons.Default.PlayArrow, contentDescription = null, tint = AccentCyan)
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("▶ Ejecutar Código en Consola", color = AccentCyan, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            }

                            if (isCodeExecuted) {
                                Spacer(modifier = Modifier.height(12.dp))
                                Surface(
                                    shape = RoundedCornerShape(10.dp),
                                    color = Color(0xFF0D2818),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, StatusGreen),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.padding(12.dp)) {
                                        Text("✔ Ejecución Exitosa (Salida de Consola):", color = StatusGreen, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                        Spacer(modifier = Modifier.height(4.dp))
                                        Text("[OK] 3 filas devueltas | Tiempo de ejecución: 12ms", color = Color.White, fontSize = 11.sp)
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    Button(
                        onClick = {
                            isDone = true
                            activity.isCompleted = true
                            onCompleteActivity(activity)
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
                        Text(
                            text = if (isDone) "✓ Laboratorio Entregado" else "Enviar Práctica de Laboratorio",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }

            // TIPO 4: ENTREGA DE TAREA O PROYECTO (ASSIGNMENT)
            if (activity.type == ActivityType.ASSIGNMENT) {
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = DarkSurface,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(24.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "Entrega de Tarea o Proyecto LMS",
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextPrimary
                                )
                            }

                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = activity.summary,
                                fontSize = 13.sp,
                                color = TextSecondary,
                                fontStyle = FontStyle.Italic
                            )

                            Spacer(modifier = Modifier.height(14.dp))
                            Text(
                                text = "Escribe tu respuesta o enlace a GitHub/Drive:",
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                color = TextPrimary
                            )
                            Spacer(modifier = Modifier.height(6.dp))

                            OutlinedTextField(
                                value = submissionText,
                                onValueChange = { submissionText = it },
                                placeholder = { Text("https://github.com/usuario/proyecto-iinicia", color = TextSecondary, fontSize = 12.sp) },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(120.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedContainerColor = DarkBackground,
                                    unfocusedContainerColor = DarkBackground,
                                    focusedBorderColor = AccentCyan,
                                    unfocusedBorderColor = DarkCardBorder,
                                    focusedTextColor = TextPrimary,
                                    unfocusedTextColor = TextPrimary
                                )
                            )

                            if (isSubmitted) {
                                Spacer(modifier = Modifier.height(12.dp))
                                Surface(
                                    shape = RoundedCornerShape(10.dp),
                                    color = Color(0xFF0D2818),
                                    border = androidx.compose.foundation.BorderStroke(1.dp, StatusGreen),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(Icons.Default.CheckCircle, contentDescription = null, tint = StatusGreen, modifier = Modifier.size(20.dp))
                                        Spacer(modifier = Modifier.width(8.dp))
                                        Text(
                                            text = "Tarea entregada exitosamente en Moodle LMS",
                                            color = StatusGreen,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    Button(
                        onClick = {
                            if (submissionText.isNotBlank()) {
                                isSubmitted = true
                                isDone = true
                                activity.isCompleted = true
                                activity.studentSubmission = submissionText
                                onCompleteActivity(activity)
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(
                                Brush.horizontalGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                            ),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                        enabled = submissionText.isNotBlank()
                    ) {
                        Text(
                            text = if (isSubmitted) "✓ Tarea Entregada en Moodle" else "Enviar Tarea al LMS",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }
        }
    }
}
