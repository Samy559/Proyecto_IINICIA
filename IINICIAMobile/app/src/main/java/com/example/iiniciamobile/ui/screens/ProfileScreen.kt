package com.example.iiniciamobile.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.iiniciamobile.data.model.DemoRole
import com.example.iiniciamobile.data.model.UpdateProfileRequest
import com.example.iiniciamobile.data.model.UserData
import com.example.iiniciamobile.data.network.NetworkModule
import com.example.iiniciamobile.data.session.SessionManager
import com.example.iiniciamobile.ui.components.ProfileInfoTileItem
import com.example.iiniciamobile.ui.theme.*
import kotlinx.coroutines.launch

@Composable
fun ProfileScreen(
    sessionManager: SessionManager,
    user: UserData,
    onLogout: () -> Unit,
    onUserUpdated: (UserData) -> Unit
) {
    val coroutineScope = rememberCoroutineScope()
    val activeRole = remember(user.role) {
        DemoRole.entries.firstOrNull { it.label.equals(user.role, ignoreCase = true) } ?: DemoRole.ESTUDIANTE
    }

    var isEditing by remember { mutableStateOf(false) }
    var editFirstName by remember { mutableStateOf(user.firstName) }
    var editLastName by remember { mutableStateOf(user.lastName) }
    var editPassword by remember { mutableStateOf("") }
    var statusMessage by remember { mutableStateOf("") }
    var isSaving by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Avatar Header Circle
        item {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Box(
                    modifier = Modifier
                        .size(80.dp)
                        .clip(CircleShape)
                        .background(
                            Brush.linearGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(activeRole.icon, contentDescription = null, tint = Color.White, modifier = Modifier.size(42.dp))
                }

                Spacer(modifier = Modifier.height(12.dp))

                Text(
                    text = user.fullName,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.Bold,
                    color = TextPrimary,
                    fontStyle = FontStyle.Italic
                )

                Text(
                    text = "ID LMS: ${user.moodleUserId} · Rol: ${user.role.ifBlank { "Estudiante" }}",
                    fontSize = 12.sp,
                    color = TextSecondary,
                    fontStyle = FontStyle.Italic
                )
            }
        }

        // Formulario de Edición de Perfil (PATCH /api/users/profile)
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
                            text = "Perfil del Estudiante",
                            color = AccentCyan,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            fontStyle = FontStyle.Italic
                        )
                        IconButton(onClick = { isEditing = !isEditing }) {
                            Icon(Icons.Default.Edit, contentDescription = "Editar", tint = AccentBlue)
                        }
                    }

                    if (isEditing) {
                        Spacer(modifier = Modifier.height(10.dp))
                        OutlinedTextField(
                            value = editFirstName,
                            onValueChange = { editFirstName = it },
                            label = { Text("Nombre", color = TextSecondary) },
                            modifier = Modifier.fillMaxWidth(),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = AccentCyan,
                                unfocusedBorderColor = DarkCardBorder,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            ),
                            singleLine = true
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        OutlinedTextField(
                            value = editLastName,
                            onValueChange = { editLastName = it },
                            label = { Text("Apellido", color = TextSecondary) },
                            modifier = Modifier.fillMaxWidth(),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = AccentCyan,
                                unfocusedBorderColor = DarkCardBorder,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            ),
                            singleLine = true
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        OutlinedTextField(
                            value = editPassword,
                            onValueChange = { editPassword = it },
                            label = { Text("Nueva Contraseña (Opcional)", color = TextSecondary) },
                            modifier = Modifier.fillMaxWidth(),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = AccentCyan,
                                unfocusedBorderColor = DarkCardBorder,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            ),
                            singleLine = true
                        )
                        Spacer(modifier = Modifier.height(12.dp))

                        Button(
                            onClick = {
                                coroutineScope.launch {
                                    isSaving = true
                                    statusMessage = ""
                                    try {
                                        val req = UpdateProfileRequest(
                                            firstName = editFirstName.trim(),
                                            lastName = editLastName.trim(),
                                            password = editPassword.trim().ifEmpty { null }
                                        )
                                        val updated = NetworkModule.updateProfile(req)
                                        sessionManager.updateUserData(updated)
                                        onUserUpdated(updated)
                                        statusMessage = "Perfil actualizado exitosamente"
                                        isEditing = false
                                    } catch (_: Throwable) {
                                        val updated = user.copy(
                                            firstName = editFirstName.trim(),
                                            lastName = editLastName.trim()
                                        )
                                        sessionManager.updateUserData(updated)
                                        onUserUpdated(updated)
                                        statusMessage = "Perfil guardado localmente"
                                        isEditing = false
                                    } finally {
                                        isSaving = false
                                    }
                                }
                            },
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.buttonColors(containerColor = AccentCyan),
                            enabled = !isSaving
                        ) {
                            if (isSaving) {
                                CircularProgressIndicator(color = Color.White, modifier = Modifier.size(20.dp))
                            } else {
                                Text("Guardar Cambios (PATCH)", color = Color.White, fontWeight = FontWeight.Bold)
                            }
                        }
                    }

                    if (statusMessage.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(statusMessage, color = StatusGreen, fontSize = 12.sp, fontStyle = FontStyle.Italic)
                    }
                }
            }
        }

        // Fila Nombre Completo
        item {
            ProfileInfoTileItem(
                icon = Icons.Default.Person,
                title = "Nombre completo",
                subtitle = user.fullName
            )
        }

        // Fila Identificador
        item {
            ProfileInfoTileItem(
                icon = Icons.Default.Badge,
                title = "Identificador Moodle",
                subtitle = "User ID: ${user.moodleUserId}"
            )
        }

        // Fila Plataforma
        item {
            ProfileInfoTileItem(
                icon = Icons.Default.School,
                title = "Plataforma Universitaria",
                subtitle = "IINICIA Moodle v4.5 Enterprise"
            )
        }

        // Fila Seguridad
        item {
            ProfileInfoTileItem(
                icon = Icons.Default.Security,
                title = "Seguridad & Tokens",
                subtitle = "Autenticación HTTP / NestJS Activa"
            )
        }

        // Botón Cerrar Sesión
        item {
            Spacer(modifier = Modifier.height(8.dp))
            Button(
                onClick = {
                    sessionManager.clearSession()
                    onLogout()
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(46.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEF4444)),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text("Cerrar Sesión", fontSize = 14.sp, fontWeight = FontWeight.Bold, fontStyle = FontStyle.Italic)
            }
        }
    }
}
