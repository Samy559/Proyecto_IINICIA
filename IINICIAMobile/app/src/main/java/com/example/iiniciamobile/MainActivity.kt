package com.example.iiniciamobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.example.iiniciamobile.data.model.Course
import com.example.iiniciamobile.data.model.UserData
import com.example.iiniciamobile.data.model.UserProgressRepository
import com.example.iiniciamobile.data.model.defaultCoursesList
import com.example.iiniciamobile.data.network.NetworkModule
import com.example.iiniciamobile.data.session.SessionManager
import com.example.iiniciamobile.ui.components.MainBottomNavBar
import com.example.iiniciamobile.ui.components.MainTopHeader
import com.example.iiniciamobile.ui.components.NavigationTab
import com.example.iiniciamobile.ui.screens.*
import com.example.iiniciamobile.ui.theme.*
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private lateinit var sessionManager: SessionManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        sessionManager = SessionManager(applicationContext)
        NetworkModule.initSessionManager(sessionManager)

        setContent {
            IINICIAMobileTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = DarkBackground
                ) {
                    AppNavigation(sessionManager = sessionManager)
                }
            }
        }
    }
}

@Composable
fun AppNavigation(sessionManager: SessionManager) {
    var currentUser by remember {
        mutableStateOf<UserData?>(sessionManager.getUserData())
    }

    if (currentUser == null || !sessionManager.isLoggedIn()) {
        LoginScreen(
            sessionManager = sessionManager,
            onSuccess = { loggedInUser -> currentUser = loggedInUser }
        )
    } else {
        MainAppContainer(
            sessionManager = sessionManager,
            user = currentUser!!,
            onLogout = {
                sessionManager.clearSession()
                currentUser = null
            },
            onUserUpdated = { updated -> currentUser = updated }
        )
    }
}

@Composable
fun MainAppContainer(
    sessionManager: SessionManager,
    user: UserData,
    onLogout: () -> Unit,
    onUserUpdated: (UserData) -> Unit
) {
    var selectedTab by remember { mutableStateOf(NavigationTab.INICIO) }
    var selectedCourse by remember { mutableStateOf<Course?>(null) }
    var courses by remember { mutableStateOf<List<Course>>(emptyList()) }
    var isLoadingCourses by remember { mutableStateOf(true) }
    var coursesErrorMessage by remember { mutableStateOf("") }
    val coroutineScope = rememberCoroutineScope()

    val fetchCoursesList = {
        coroutineScope.launch {
            isLoadingCourses = true
            coursesErrorMessage = ""
            try {
                val result = NetworkModule.getCourses(user.moodleUserId, user.email)
                courses = result
            } catch (_: Throwable) {
                courses = UserProgressRepository.resolveUserCourses(user.email, defaultCoursesList)
            } finally {
                isLoadingCourses = false
            }
        }
    }

    LaunchedEffect(user.id, user.email, user.moodleUserId) {
        fetchCoursesList()
    }

    if (selectedCourse != null) {
        CourseDetailScreen(
            user = user,
            course = selectedCourse!!,
            onBack = { selectedCourse = null }
        )
    } else {
        Scaffold(
            topBar = { MainTopHeader() },
            bottomBar = {
                MainBottomNavBar(
                    selectedTab = selectedTab,
                    onTabSelected = { selectedTab = it }
                )
            },
            containerColor = DarkBackground
        ) { paddingValues ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
            ) {
                when (selectedTab) {
                    NavigationTab.INICIO -> HomeScreen(
                        user = user,
                        courses = courses,
                        onSelectCourse = { selectedCourse = it },
                        onGoToCourses = { selectedTab = NavigationTab.CURSOS }
                    )
                    NavigationTab.CURSOS -> CoursesScreen(
                        user = user,
                        courses = courses,
                        isLoading = isLoadingCourses,
                        errorMessage = coursesErrorMessage,
                        onRetry = { fetchCoursesList() },
                        onSelectCourse = { selectedCourse = it },
                        onEnrollCourse = { target ->
                            courses = courses.map { c ->
                                if (c.id == target.id) c.copy(isEnrolled = true, progress = 0) else c
                            }
                            selectedCourse = target.copy(isEnrolled = true, progress = 0)
                        }
                    )
                    NavigationTab.CHAT -> ChatScreen(user = user)
                    NavigationTab.PERFIL -> ProfileScreen(
                        sessionManager = sessionManager,
                        user = user,
                        onLogout = onLogout,
                        onUserUpdated = onUserUpdated
                    )
                }
            }
        }
    }
}
