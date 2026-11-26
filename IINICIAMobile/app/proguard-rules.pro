# ProGuard / R8 Keep Rules para IINICIA Móvil

# Conservar modelos DTOs de Retrofit y Gson
-keep class com.example.iiniciamobile.data.model.** { *; }
-keepclassmembers class com.example.iiniciamobile.data.model.** { *; }

# Conservar interfaces de Retrofit
-keep interface com.example.iiniciamobile.data.network.IiniciaApiService { *; }

# Conservar anotaciones de Retrofit y Gson
-keepattributes Signature
-keepattributes *Annotation*
-keepattributes EnclosingMethod
-keepattributes InnerClasses

# Conservar Retrofit y OkHttp
-dontwarn okhttp3.**
-dontwarn retrofit2.**
-keep class retrofit2.** { *; }
-keep class okhttp3.** { *; }
