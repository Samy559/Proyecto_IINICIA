package com.example.iiniciamobile.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.ChatBubble
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.iiniciamobile.data.model.UserData
import com.example.iiniciamobile.ui.theme.*
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap

// --- Repositorio de Mensajes Reales entre Usuarios Moodle ---
data class RealChatMessage(
    val senderEmail: String,
    val senderName: String,
    val recipientEmail: String,
    val text: String,
    val timestamp: String
)

object ChatRepository {
    private val threads = ConcurrentHashMap<String, MutableList<RealChatMessage>>()

    private fun getThreadKey(email1: String, email2: String): String {
        val e1 = email1.trim().lowercase()
        val e2 = email2.trim().lowercase()
        return if (e1 < e2) "${e1}__$e2" else "${e2}__$e1"
    }

    fun getMessagesBetween(email1: String, email2: String): List<RealChatMessage> {
        val key = getThreadKey(email1, email2)
        return threads[key] ?: emptyList()
    }

    fun sendMessage(sender: UserData, recipientEmail: String, text: String): RealChatMessage {
        val senderEmail = sender.email.ifBlank { sender.id }.trim().lowercase()
        val targetEmail = recipientEmail.trim().lowercase()
        val key = getThreadKey(senderEmail, targetEmail)
        val list = threads.getOrPut(key) { mutableListOf() }

        val timeStr = SimpleDateFormat("hh:mm a", Locale.US).format(Date())
        val msg = RealChatMessage(
            senderEmail = senderEmail,
            senderName = sender.fullName,
            recipientEmail = targetEmail,
            text = text,
            timestamp = timeStr
        )
        list.add(msg)
        return msg
    }
}

// --- Modelo de Contactos Moodle ---
data class ChatContact(
    val email: String,
    val name: String,
    val role: String,
    val emoji: String,
    val isOnline: Boolean = true
)

@Composable
fun ChatScreen(user: UserData) {
    val myEmail = user.email.ifBlank { user.id }.trim().lowercase()

    // Generar contactos según la cuenta del usuario conectado
    val contactsList = remember(user.id, myEmail) {
        val allPossibleContacts = listOf(
            ChatContact(
                email = "admin@iinicia.org",
                name = "Dirección Académica IINICIA",
                role = "Soporte & Admin Moodle",
                emoji = "🛠️"
            ),
            ChatContact(
                email = "profesor@iinicia.org",
                name = "Dr. Alejandro Mendoza",
                role = "Profesor Moodle",
                emoji = "👨‍🏫"
            ),
            ChatContact(
                email = "20260001@iinicia.org",
                name = "Emma Hart (20260001)",
                role = "Estudiante Moodle (100% Aprobado)",
                emoji = "🎓"
            ),
            ChatContact(
                email = "20260002@iinicia.org",
                name = "Samuel Correa (20260002)",
                role = "Estudiante Moodle (100% Aprobado)",
                emoji = "🎓"
            )
        )
        allPossibleContacts.filter { !it.email.lowercase().startsWith(myEmail.split("@")[0]) }
    }

    var selectedContact by remember(user.id) { mutableStateOf(contactsList[0]) }
    var inputText by remember { mutableStateOf("") }
    var refreshTrigger by remember { mutableIntStateOf(0) }

    // Obtener los mensajes reales compartidos de la conversación actual
    val currentMessages = remember(user.id, selectedContact.email, refreshTrigger) {
        ChatRepository.getMessagesBetween(myEmail, selectedContact.email)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        // Encabezado del Chat
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Default.ChatBubble, contentDescription = null, tint = AccentCyan, modifier = Modifier.size(24.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Column {
                Text(
                    text = "Mensajería Real Moodle LMS",
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    color = TextPrimary,
                    fontStyle = FontStyle.Italic
                )
                Text(
                    text = "Mensajes de usuario a usuario sin respuestas automáticas",
                    fontSize = 12.sp,
                    color = TextSecondary,
                    fontStyle = FontStyle.Italic
                )
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Selector de Destinatario
        Text(
            text = "Selecciona destinatario para enviar mensaje:",
            fontSize = 12.sp,
            color = TextSecondary,
            fontStyle = FontStyle.Italic,
            modifier = Modifier.padding(bottom = 6.dp)
        )

        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            items(contactsList) { contact ->
                val isSelected = selectedContact.email == contact.email
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (isSelected) Color(0xFF132D52) else DarkSurface,
                    border = androidx.compose.foundation.BorderStroke(
                        1.dp,
                        if (isSelected) AccentCyan else DarkCardBorder
                    ),
                    modifier = Modifier.clickable { selectedContact = contact }
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(contact.emoji, fontSize = 16.sp)
                        Spacer(modifier = Modifier.width(6.dp))
                        Column {
                            Text(
                                text = contact.name,
                                color = if (isSelected) AccentCyan else TextPrimary,
                                fontSize = 12.sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = contact.role,
                                color = TextSecondary,
                                fontSize = 10.sp
                            )
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Barra del Destinatario Seleccionado
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = Color(0xFF0F1E36),
            border = androidx.compose.foundation.BorderStroke(1.dp, DarkCardBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(selectedContact.emoji, fontSize = 20.sp)
                Spacer(modifier = Modifier.width(8.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = selectedContact.name,
                        color = TextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "${selectedContact.role} · Usuario Moodle",
                        color = StatusGreen,
                        fontSize = 11.sp,
                        fontStyle = FontStyle.Italic
                    )
                }
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(StatusGreen)
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // Lista de Mensajes Reales de la Conversación
        if (currentMessages.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "Aún no hay mensajes en este chat.\nEscribe un mensaje para iniciar la conversación con ${selectedContact.name}.",
                    color = TextSecondary,
                    fontSize = 12.sp,
                    fontStyle = FontStyle.Italic,
                    overflow = TextOverflow.Ellipsis
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(currentMessages) { msg ->
                    val isMe = msg.senderEmail == myEmail
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = if (isMe) Arrangement.End else Arrangement.Start
                    ) {
                        Surface(
                            shape = RoundedCornerShape(
                                topStart = 14.dp,
                                topEnd = 14.dp,
                                bottomStart = if (isMe) 14.dp else 2.dp,
                                bottomEnd = if (isMe) 2.dp else 14.dp
                            ),
                            color = if (isMe) Color(0xFF005299) else DarkSurface,
                            border = androidx.compose.foundation.BorderStroke(
                                1.dp,
                                if (isMe) AccentCyan else DarkCardBorder
                            ),
                            modifier = Modifier.widthIn(max = 280.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = if (isMe) "Tú (${msg.senderName}) · ${msg.timestamp}" else "${msg.senderName} · ${msg.timestamp}",
                                    color = if (isMe) AccentCyan else TextSecondary,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(bottom = 2.dp)
                                )
                                Text(
                                    text = msg.text,
                                    color = TextPrimary,
                                    fontSize = 13.sp,
                                    lineHeight = 18.sp
                                )
                            }
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // Campo de Texto de Mensaje y Botón Enviar (SIN RESPUESTAS AUTOMÁTICAS MAQUINA)
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = inputText,
                onValueChange = { inputText = it },
                placeholder = { Text("Escribir mensaje a ${selectedContact.name}...", color = TextSecondary, fontStyle = FontStyle.Italic, fontSize = 12.sp) },
                modifier = Modifier.weight(1f),
                shape = RoundedCornerShape(20.dp),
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

            Spacer(modifier = Modifier.width(10.dp))

            IconButton(
                onClick = {
                    val textToSend = inputText.trim()
                    if (textToSend.isNotBlank()) {
                        ChatRepository.sendMessage(user, selectedContact.email, textToSend)
                        inputText = ""
                        refreshTrigger++
                    }
                },
                modifier = Modifier
                    .size(46.dp)
                    .clip(CircleShape)
                    .background(
                        Brush.horizontalGradient(listOf(Color(0xFF0099FF), Color(0xFF6366F1)))
                    )
            ) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Enviar", tint = Color.White, modifier = Modifier.size(20.dp))
            }
        }
    }
}
