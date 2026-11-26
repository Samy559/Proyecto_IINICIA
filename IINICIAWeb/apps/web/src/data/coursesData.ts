export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  duration: string;
  type: 'lesson' | 'lab' | 'quiz';
  summary: string;
  content: string[];
  keyPoints: string[];
  codeExample?: {
    language: string;
    title: string;
    code: string;
    outputHeaders?: string[];
    outputRows?: string[][];
  };
  interactivePrompt?: {
    title: string;
    instruction: string;
    starterCode: string;
    expectedKeywords: string[];
    successMessage: string;
    sampleOutputHeaders: string[];
    sampleOutputRows: string[][];
  };
}

export interface CourseModule {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface CourseData {
  id: number;
  slug: string;
  title: string;
  fullTitle: string;
  category: 'Cursos' | 'Certificaciones' | 'Diplomados';
  image: string;
  badge: string;
  duration: string;
  level: string;
  instructor: string;
  description: string;
  objectives: string[];
  modules: CourseModule[];
  finalQuiz: QuizQuestion[];
}

export const COURSES_CATALOG: CourseData[] = [
  {
    id: 1,
    slug: 'base-de-datos',
    title: 'Base de Datos',
    fullTitle: 'Fundamentos y Diseño de Base de Datos Relacionales',
    category: 'Cursos',
    image: '/course-base-de-datos.png',
    badge: 'Free',
    duration: '20 Horas',
    level: 'Principiante a Intermedio',
    instructor: 'Dr. Alejandro Mendoza · Facultad de Ingeniería IINICIA',
    description:
      'Domina el diseño, modelado entidad-relación, normalización e implementación de bases de datos relacionales con lenguaje SQL estándar. Aprende a estructurar esquemas profesionales como ANA_OBJECT y ANA_RELATIONSHIP utilizados en sistemas empresariales.',
    objectives: [
      'Comprender la arquitectura de un Sistema Gestor de Bases de Datos (SGBD) y el modelo relacional.',
      'Diseñar diagramas Entidad-Relación (DER) con llaves primarias (PK) y llaves foráneas (FK).',
      'Aplicar las Formas Normales (1FN, 2FN, 3FN) para eliminar redundancia y garantizar integridad.',
      'Escribir consultas SQL (DDL y DML): CREATE TABLE, INSERT, SELECT, INNER JOIN y agregaciones.',
    ],
    modules: [
      {
        id: 'mod-bd-1',
        title: 'Módulo 1: Modelo Entidad-Relación y Arquitectura de Datos',
        description: 'Estructuración de entidades, atributos, relaciones y claves en bases de datos.',
        lessons: [
          {
            id: 'bd-1-1',
            title: '1.1 Introducción a las Bases de Datos y el Modelo Relacional',
            duration: '25 min',
            type: 'lesson',
            summary:
              'Qué es una base de datos relacional, cómo se organizan las tablas (entidades), columnas (atributos) y filas (tuplas/registros).',
            content: [
              'Una Base de Datos es una colección estructurada de información relacionada que permite almacenar, consultar y actualizar datos de forma segura y eficiente. En el modelo relacional —propuesto por Edgar F. Codd—, los datos se representan en tablas bidimensionales llamadas relaciones.',
              'Cada tabla representa una entidad del mundo real (por ejemplo: Estudiante, Curso, Inscripción o, como se observa en nuestro esquema técnico, ANA_OBJECT, ANA_SOURCE y ANA_RELATIONSHIP). Cada columna corresponde a un atributo con un tipo de dato definido (INTEGER, VARCHAR, TIMESTAMP, BOOLEAN) y cada fila representa un registro único.',
              'Para identificar de manera inequívoca cada fila dentro de una tabla utilizamos una Llave Primaria (Primary Key o PK). Para vincular dos tablas entre sí utilizamos una Llave Foránea (Foreign Key o FK), la cual apunta a la llave primaria de otra tabla garantizando la integridad referencial.',
            ],
            keyPoints: [
              'Entidad (Tabla): Representa un objeto o concepto (ej. estudiantes, cursos).',
              'Atributo (Columna): Propiedad específica de la entidad (ej. id, nombre, fecha_creacion).',
              'Llave Primaria (PK): Identificador único irrepetible de cada registro (ej. OBJ_OID).',
              'Llave Foránea (FK): Campo que referencia a la PK de otra tabla para crear relaciones (ej. REL_PARENT_FK).',
            ],
            codeExample: {
              language: 'sql',
              title: 'Estructura de tablas relacionales con PK y FK',
              code: `CREATE TABLE estudiantes (
  estudiante_id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(120) UNIQUE NOT NULL,
  fecha_registro DATE DEFAULT CURRENT_DATE
);

CREATE TABLE inscripciones (
  inscripcion_id SERIAL PRIMARY KEY,
  estudiante_id INT NOT NULL REFERENCES estudiantes(estudiante_id),
  curso VARCHAR(100) NOT NULL,
  calificacion DECIMAL(4,2)
);`,
              outputHeaders: ['Tabla Creada', 'Llave Primaria (PK)', 'Relación (FK)'],
              outputRows: [
                ['estudiantes', 'estudiante_id', 'Ninguna (Tabla Padre)'],
                ['inscripciones', 'inscripcion_id', 'estudiante_id -> estudiantes(estudiante_id)'],
              ],
            },
          },
          {
            id: 'bd-1-2',
            title: '1.2 Cardinalidad y Normalización (1FN, 2FN y 3FN)',
            duration: '30 min',
            type: 'lesson',
            summary:
              'Cómo definir relaciones 1:1, 1:N y N:M y aplicar las tres primeras formas normales para evitar anomalías de datos.',
            content: [
              'La cardinalidad define cuántas instancias de una entidad se relacionan con instancias de otra entidad. Las tres cardinalidades fundamentales son: Uno a Uno (1:1), Uno a Muchos (1:N) y Muchos a Muchos (N:M). En las relaciones Muchos a Muchos (por ejemplo, muchos estudiantes inscritos en muchos cursos), siempre se crea una tabla intermedia o asociativa.',
              'La Normalización es el proceso sistemático de organizar las tablas para reducir la redundancia de datos y evitar anomalías al insertar, actualizar o eliminar información.',
              '• Primera Forma Normal (1FN): Todos los atributos deben ser atómicos (sin listas ni valores repetidos en una misma celda) y la tabla debe contar con una llave primaria.\n• Segunda Forma Normal (2FN): Cumple 1FN y todo atributo que no sea clave depende por completo de toda la llave primaria (no de una parte de ella).\n• Tercera Forma Normal (3FN): Cumple 2FN y no existen dependencias transitivas entre atributos que no son clave.',
            ],
            keyPoints: [
              'Relación 1:N: La llave primaria del lado "1" pasa como llave foránea al lado "N".',
              'Relación N:M: Requiere una tabla puente con dos llaves foráneas (ej. tabla ANA_RELATIONSHIP).',
              '1FN: Valores atómicos por celda.',
              '2FN y 3FN: Cada columna depende única y directamente de la llave primaria de su tabla.',
            ],
          },
        ],
      },
      {
        id: 'mod-bd-2',
        title: 'Módulo 2: Lenguaje SQL Práctico y Consultas Relacionales',
        description: 'Inserción, filtrado, unión de tablas (JOIN) y laboratorio interactivo de SQL.',
        lessons: [
          {
            id: 'bd-2-1',
            title: '2.1 Laboratorio Interactivo: Consultas SELECT, WHERE y ORDER BY',
            duration: '35 min',
            type: 'lab',
            summary:
              'Aprende a consultar y filtrar información de una base de datos y practica directamente en el simulador SQL.',
            content: [
              'La sentencia SELECT es el comando más utilizado en SQL. Permite recuperar columnas específicas o todas las columnas (*) de una tabla, aplicar filtros lógicos mediante la cláusula WHERE y ordenar los resultados con ORDER BY.',
              'Las cláusulas de un SELECT se evalúan en un orden lógico específico: primero se identifica la tabla origen (FROM), luego se filtran las filas que cumplen la condición (WHERE), después se agrupan si existe GROUP BY, se proyectan las columnas (SELECT) y finalmente se ordena el resultado (ORDER BY).',
              'Utiliza el laboratorio interactivo de abajo para ejecutar tu propia consulta SQL sobre la tabla de cursos y estudiantes de Universidad IINICIA.',
            ],
            keyPoints: [
              'SELECT columna1, columna2 FROM tabla: selecciona únicamente los campos necesarios.',
              'WHERE condicion: filtra filas usando operadores (=, >, <, >=, <=, AND, OR, LIKE).',
              'ORDER BY columna ASC | DESC: ordena los resultados de forma ascendente o descendente.',
            ],
            interactivePrompt: {
              title: 'Simulador SQL en Vivo — Universidad IINICIA',
              instruction:
                'Ejecuta la consulta SQL (puedes modificarla libremente, asegurándote de usar SELECT y FROM estudiantes) para consultar los alumnos activos y su promedio:',
              starterCode: `SELECT estudiante_id, nombre, carrera, promedio\nFROM estudiantes\nWHERE promedio >= 9.0\nORDER BY promedio DESC;`,
              expectedKeywords: ['select', 'from', 'estudiantes'],
              successMessage: '¡Consulta ejecutada correctamente! 3 filas devueltas en 0.004s.',
              sampleOutputHeaders: ['estudiante_id', 'nombre', 'carrera', 'promedio'],
              sampleOutputRows: [
                ['101', 'Emma Hart', 'Ingeniería en Sistemas', '9.8'],
                ['104', 'Carlos Rivera', 'Ciencia de Datos', '9.5'],
                ['108', 'Sofía Morales', 'Telecomunicaciones', '9.2'],
              ],
            },
          },
          {
            id: 'bd-2-2',
            title: '2.2 Uniones Relacionales (INNER JOIN, LEFT JOIN) y Agregación',
            duration: '30 min',
            type: 'lesson',
            summary:
              'Combinación de múltiples tablas mediante llaves foráneas y funciones de agregación (COUNT, AVG, SUM).',
            content: [
              'En una base de datos normalizada, la información se distribuye en varias tablas. Para reconstruir vistas completas utilizamos la cláusula JOIN, la cual combina filas de dos o más tablas basándose en una columna relacionada (generalmente PK = FK).',
              '• INNER JOIN: Devuelve únicamente los registros que tienen coincidencia en ambas tablas.\n• LEFT JOIN: Devuelve todos los registros de la tabla izquierda y los coincidentes de la tabla derecha (o NULL si no hay coincidencia).',
              'Además, las funciones de agregación como COUNT(), SUM(), AVG(), MIN() y MAX() junto con GROUP BY permiten generar reportes estadísticos precisos en una sola consulta.',
            ],
            keyPoints: [
              'INNER JOIN une tablas donde la llave foránea coincide con la llave primaria.',
              'LEFT JOIN conserva todas las filas de la tabla principal aunque aún no tengan registros hijos.',
              'GROUP BY agrupa resultados para calcular totales o promedios por categoría.',
            ],
            codeExample: {
              language: 'sql',
              title: 'Reporte de inscripciones con INNER JOIN y GROUP BY',
              code: `SELECT c.titulo AS curso,
       COUNT(i.inscripcion_id) AS total_alumnos,
       ROUND(AVG(i.calificacion), 2) AS promedio_curso
FROM cursos c
INNER JOIN inscripciones i ON c.curso_id = i.curso_id
GROUP BY c.titulo
ORDER BY total_alumnos DESC;`,
              outputHeaders: ['curso', 'total_alumnos', 'promedio_curso'],
              outputRows: [
                ['Base de Datos', '148', '9.45'],
                ['Inter Comunicaciones', '132', '9.38'],
              ],
            },
          },
        ],
      },
    ],
    finalQuiz: [
      {
        id: 'q-bd-1',
        question: '¿Cuál es la función principal de una Llave Primaria (Primary Key - PK) en una tabla relacional?',
        options: [
          'Identificar de manera única cada registro (fila) dentro de la tabla sin permitir valores nulos ni duplicados.',
          'Permitir que una columna almacene múltiples valores separados por comas.',
          'Encriptar automáticamente la contraseña del usuario en el servidor.',
          'Ordenar alfabéticamente el nombre de las columnas de la base de datos.',
        ],
        correctIndex: 0,
        explanation:
          'Una Llave Primaria (PK) garantiza la unicidad de cada fila en la tabla y nunca puede contener valores NULL.',
      },
      {
        id: 'q-bd-2',
        question: '¿Qué elemento se utiliza para establecer una relación entre dos tablas en una base de datos relacional?',
        options: [
          'Una Llave Foránea (Foreign Key - FK) que referencia a la Llave Primaria (PK) de otra tabla.',
          'Un comentario dentro del código SQL.',
          'Una cláusula ORDER BY.',
          'Una variable temporal del navegador.',
        ],
        correctIndex: 0,
        explanation:
          'La Llave Foránea (FK) apunta a la PK de la tabla padre, asegurando la integridad referencial entre ambas tablas.',
      },
      {
        id: 'q-bd-3',
        question: '¿Qué exige la Primera Forma Normal (1FN) en el diseño de bases de datos?',
        options: [
          'Que todos los atributos contengan valores atómicos (indivisibles) y no existan grupos repetitivos en una celda.',
          'Que la base de datos tenga exactamente tres tablas.',
          'Que todas las columnas sean de tipo texto (VARCHAR).',
          'Que no existan llaves primarias en ninguna tabla.',
        ],
        correctIndex: 0,
        explanation:
          'La 1FN establece que cada celda de una tabla debe contener un único valor atómico y cada registro debe ser único.',
      },
      {
        id: 'q-bd-4',
        question: '¿Qué sentencia SQL se utiliza para consultar y recuperar datos de una tabla filtrando por una condición?',
        options: [
          'SELECT ... FROM ... WHERE ...',
          'DROP TABLE ...',
          'ALTER DATABASE ...',
          'TRUNCATE ...',
        ],
        correctIndex: 0,
        explanation:
          'SELECT recupera las columnas, FROM indica la tabla origen y WHERE aplica la condición de filtrado.',
      },
      {
        id: 'q-bd-5',
        question: '¿Qué tipo de JOIN devuelve únicamente las filas que tienen coincidencia en ambas tablas relacionadas?',
        options: [
          'INNER JOIN',
          'FULL OUTER JOIN',
          'CROSS JOIN',
          'DROP JOIN',
        ],
        correctIndex: 0,
        explanation:
          'INNER JOIN intersecta ambas tablas devolviendo solo las filas donde se cumple la condición de unión (ON a.id = b.a_id).',
      },
    ],
  },
  {
    id: 2,
    slug: 'inter-comunicaciones',
    title: 'Inter Comunicaciones',
    fullTitle: 'Fundamentos de Inter Comunicaciones: Protocolos, Transmisión y Convergencia',
    category: 'Cursos',
    image: '/course-inter-comunicaciones.png',
    badge: 'Free',
    duration: '20 Horas',
    level: 'Principiante a Intermedio',
    instructor: 'Dra. Valeria Solís · Facultad de Telecomunicaciones IINICIA',
    description:
      'Aprende los pilares de las telecomunicaciones modernas tal como lo establece el programa oficial de IINICIA: Protocolos de Red (OSI y TCP/IP), Transmisión de Datos (medios físicos, inalámbricos, ancho de banda y direccionamiento) y Convergencia Tecnológica (VoIP, IoT, Cloud y 5G).',
    objectives: [
      'Comprender las capas del Modelo OSI y la arquitectura TCP/IP en los Protocolos de Red.',
      'Analizar los principios de Transmisión de Datos: señales digitales, fibra óptica, latencia y caudal eficaz.',
      'Configurar y verificar direccionamiento IPv4, máscaras de subred y diagnóstico de conectividad.',
      'Dominar la Convergencia Tecnológica que integra voz, datos y video sobre redes IP de próxima generación.',
    ],
    modules: [
      {
        id: 'mod-ic-1',
        title: 'Módulo 1: Protocolos de Red (Arquitectura OSI y TCP/IP)',
        description: 'Estándares de interconexión, encapsulamiento y protocolos esenciales de Internet.',
        lessons: [
          {
            id: 'ic-1-1',
            title: '1.1 El Modelo OSI de 7 Capas y la Pila TCP/IP',
            duration: '25 min',
            type: 'lesson',
            summary:
              'Cómo se comunican los sistemas heterogéneos mediante capas estandarizadas desde el medio físico hasta la aplicación.',
            content: [
              'La intercomunicación entre dispositivos de distintos fabricantes es posible gracias a los Protocolos de Red: conjuntos de reglas formales que definen el formato, la sincronización, la secuenciación y el control de errores en el intercambio de mensajes.',
              'El Modelo de Referencia OSI (Open Systems Interconnection) divide la comunicación en 7 capas jerárquicas:\n7. Aplicación (HTTP, DNS, SMTP)\n6. Presentación (Cifrado TLS, formato JSON/UTF-8)\n5. Sesión (Control de diálogos)\n4. Transporte (Segmentación TCP / datagramas UDP y puertos)\n3. Red (Direccionamiento lógico IP y enrutamiento mediante routers)\n2. Enlace de Datos (Direcciones físicas MAC, tramas Ethernet y switches)\n1. Física (Bits sobre fibra óptica, cobre o radiofrecuencia).',
              'En la práctica moderna de Internet utilizamos la arquitectura TCP/IP (4 capas: Acceso a la Red, Internet, Transporte y Aplicación), donde cada capa encapsula los datos de la capa superior agregando su propio encabezado (Header).',
            ],
            keyPoints: [
              'Capa 4 (Transporte): TCP ofrece entrega confiable orientada a conexión; UDP ofrece baja latencia sin conexión.',
              'Capa 3 (Red): El protocolo IP encamina paquetes entre distintas redes usando direcciones lógicas.',
              'Capa 2 (Enlace): Ethernet gestiona la entrega local dentro de la misma red mediante direcciones MAC.',
              'Encapsulamiento: Datos -> Segmento (L4) -> Paquete (L3) -> Trama (L2) -> Bits (L1).',
            ],
            codeExample: {
              language: 'text',
              title: 'Mapa de Encapsulamiento y Unidades de Datos de Protocolo (PDU)',
              code: `Capa 7-5 (Aplicación) : [ Datos de Usuario (HTTPS / JSON) ]
Capa 4   (Transporte) : [ Puerto Origen | Puerto Destino (443) | Datos ] -> SEGMENTO TCP
Capa 3   (Red)        : [ IP Origen | IP Destino | Segmento TCP ]        -> PAQUETE IP
Capa 2   (Enlace)     : [ MAC Destino | MAC Origen | Paquete IP | FCS ]  -> TRAMA ETHERNET
Capa 1   (Física)     : 0101101001110010101101...                        -> BITS EN MEDIO FÍSICO`,
              outputHeaders: ['Capa', 'PDU (Unidad de Datos)', 'Protocolos Clave'],
              outputRows: [
                ['4 - Transporte', 'Segmento / Datagrama', 'TCP, UDP'],
                ['3 - Red', 'Paquete', 'IPv4, IPv6, ICMP, OSPF'],
                ['2 - Enlace de Datos', 'Trama (Frame)', 'Ethernet (802.3), Wi-Fi (802.11)'],
                ['1 - Física', 'Bits', 'Fibra Óptica, UTP Cat6, 5G NR'],
              ],
            },
          },
          {
            id: 'ic-1-2',
            title: '1.2 Direccionamiento IP, DNS y Diagnóstico de Red',
            duration: '30 min',
            type: 'lab',
            summary:
              'Cómo funcionan las direcciones IPv4/IPv6, la resolución de nombres DNS y las pruebas de conectividad en vivo.',
            content: [
              'Para que dos nodos puedan intercomunicarse a través de una red IP, cada interfaz necesita una dirección IP única y una máscara de subred que distingue la porción de Red de la porción de Host (por ejemplo, 192.168.10.25/24 indica que los primeros 24 bits identifican la red 192.168.10.0).',
              'El protocolo DNS (Domain Name System, puerto 53) traduce nombres de dominio legibles por humanos (como campus.iinicia.org) en direcciones IP numéricas para que los routers puedan encaminar los paquetes.',
              'Practica en el simulador de red de abajo ejecutando comandos de diagnóstico y cálculo de transmisión.',
            ],
            keyPoints: [
              'IPv4 utiliza direcciones de 32 bits (4 octetos) e IPv6 utiliza direcciones de 128 bits.',
              'La Puerta de Enlace Predeterminada (Default Gateway) es la IP del router que conecta nuestra red local con el exterior.',
              'ICMP (ping / traceroute) permite verificar la alcanzabilidad y medir el tiempo de ida y vuelta (RTT).',
            ],
            interactivePrompt: {
              title: 'Simulador de Diagnóstico de Intercomunicaciones',
              instruction:
                'Ejecuta el comando de verificación de red y análisis de ruta hacia el nodo central de Universidad IINICIA (asegúrate de incluir ping o traceroute):',
              starterCode: `ping -c 4 campus.iinicia.org\ntraceroute campus.iinicia.org`,
              expectedKeywords: ['ping', 'iinicia'],
              successMessage: '¡Diagnóstico completado! 0% pérdida de paquetes · Latencia media: 11.4 ms.',
              sampleOutputHeaders: ['Salto / Secuencia', 'Nodo / IP', 'Tiempo RTT', 'Estado'],
              sampleOutputRows: [
                ['icmp_seq=1', '192.168.1.1 (Gateway Local)', '1.2 ms', 'TTL=64 OK'],
                ['icmp_seq=2', '10.24.0.1 (Backbone Óptico)', '5.8 ms', 'TTL=62 OK'],
                ['icmp_seq=3', '198.51.100.42 (campus.iinicia.org)', '11.4 ms', 'TTL=58 OK'],
              ],
            },
          },
        ],
      },
      {
        id: 'mod-ic-2',
        title: 'Módulo 2: Transmisión de Datos y Convergencia Tecnológica',
        description: 'Medios de transmisión, capacidad de canal, VoIP, IoT y redes convergentes.',
        lessons: [
          {
            id: 'ic-2-1',
            title: '2.1 Transmisión de Datos: Medios Guiados, Inalámbricos y Ancho de Banda',
            duration: '30 min',
            type: 'lesson',
            summary:
              'Principios físicos de la transmisión de datos: fibra óptica, par trenzado, espectro inalámbrico, caudal (throughput) y control de errores.',
            content: [
              'La Transmisión de Datos estudia la transferencia física de información entre dos o más puntos mediante señales electromagnéticas, eléctricas o lumínicas. Los medios de transmisión se clasifican en guiados (cobre par trenzado UTP, cable coaxial y fibra óptica monomodo/multimodo) y no guiados o inalámbricos (Wi-Fi, microondas, enlaces satelitales y redes celulares 4G/5G).',
              'Tres métricas determinan el desempeño de cualquier enlace de transmisión:\n1. Ancho de Banda (Bandwidth): Capacidad máxima teórica del canal medida en bits por segundo (Mbps / Gbps).\n2. Caudal Eficaz (Throughput): Velocidad real de transferencia de datos útiles en un momento dado.\n3. Latencia y Jitter: Tiempo que tarda un paquete en llegar de origen a destino y la variación de dicho retardo.',
              'Para garantizar que los datos lleguen íntegros a pesar del ruido o atenuación del canal, la capa de enlace emplea códigos de detección de errores como CRC (Verificación de Redundancia Cíclica) y retransmisión automática (ARQ).',
            ],
            keyPoints: [
              'Modos de transmisión: Simplex (unidireccional), Half-Duplex (bidireccional alternado) y Full-Duplex (bidireccional simultáneo).',
              'La fibra óptica transmite pulsos de luz inmune a interferencias electromagnéticas a distancias de decenas de kilómetros.',
              'La multiplexación (FDM, TDM, WDM) permite compartir un mismo medio físico entre múltiples canales simultáneos.',
            ],
          },
          {
            id: 'ic-2-2',
            title: '2.2 Convergencia Tecnológica: Redes Unificadas, VoIP, Cloud e IoT',
            duration: '25 min',
            type: 'lesson',
            summary:
              'Cómo las redes de voz, video y datos convergen en una única infraestructura IP inteligente con Calidad de Servicio (QoS).',
            content: [
              'Históricamente, las organizaciones mantenían redes separadas para telefonía (PSTN), televisión/video y datos informáticos. La Convergencia Tecnológica es la integración de todos los servicios de comunicación (voz, datos, video en alta definición y sensores IoT) sobre una misma infraestructura de red basada en el protocolo IP.',
              'Para que el tráfico en tiempo real —como una videollamada o telefonía VoIP (protocolos SIP y RTP)— no sufra cortes cuando alguien descarga archivos pesados, las redes convergentes aplican políticas de Calidad de Servicio (QoS, Quality of Service). QoS clasifica y prioriza los paquetes críticos de voz y video en las colas de los routers.',
              'Hoy en día, la convergencia tecnológica se extiende hacia las Redes Definidas por Software (SDN), la computación en la nube (Cloud Computing), el Internet de las Cosas (IoT) y las redes 5G, permitiendo ecosistemas digitales totalmente interconectados.',
            ],
            keyPoints: [
              'Convergencia Tecnológica: Unificación de voz, video y datos sobre una sola red IP.',
              'VoIP (SIP / RTP): Digitaliza y empaqueta la voz humana para transmitirla sobre redes de datos.',
              'QoS (Calidad de Servicio): Prioriza el tráfico sensible a la latencia (voz y videoconferencia) frente a descargas masivas.',
              'SDN e IoT: Automatización de redes y conexión inteligente de millones de dispositivos.',
            ],
          },
        ],
      },
    ],
    finalQuiz: [
      {
        id: 'q-ic-1',
        question: '¿En qué capa del Modelo OSI operan las direcciones lógicas IP y los routers para encaminar paquetes?',
        options: [
          'Capa 3: Capa de Red',
          'Capa 1: Capa Física',
          'Capa 7: Capa de Aplicación',
          'Capa 6: Capa de Presentación',
        ],
        correctIndex: 0,
        explanation:
          'La Capa 3 (Red) se encarga del direccionamiento lógico (IP) y la determinación de la mejor ruta mediante routers.',
      },
      {
        id: 'q-ic-2',
        question: '¿Cuál es la diferencia principal entre los protocolos de transporte TCP y UDP?',
        options: [
          'TCP es orientado a la conexión y garantiza la entrega ordenada sin pérdidas; UDP no establece conexión y prioriza baja latencia.',
          'UDP solo funciona en cables de cobre y TCP solo en fibra óptica.',
          'TCP pertenece a la capa física y UDP a la capa de aplicación.',
          'No existe ninguna diferencia entre ambos protocolos.',
        ],
        correctIndex: 0,
        explanation:
          'TCP utiliza acuses de recibo (ACK) y retransmisión para garantizar confiabilidad, mientras que UDP envía datagramas rápidos ideales para streaming y DNS.',
      },
      {
        id: 'q-ic-3',
        question: 'En Transmisión de Datos, ¿qué modo permite transmitir y recibir información en ambas direcciones de forma simultánea?',
        options: [
          'Full-Duplex',
          'Simplex',
          'Half-Duplex',
          'Unicast pasivo',
        ],
        correctIndex: 0,
        explanation:
          'El modo Full-Duplex permite que ambos extremos transmitan y reciban datos al mismo tiempo sin colisiones.',
      },
      {
        id: 'q-ic-4',
        question: '¿Qué medio de transmisión guiado utiliza pulsos de luz y es completamente inmune a las interferencias electromagnéticas?',
        options: [
          'Fibra Óptica',
          'Cable Par Trenzado UTP Categoría 5',
          'Cable Coaxial RG-6',
          'Infrarrojo de corto alcance',
        ],
        correctIndex: 0,
        explanation:
          'La fibra óptica guía haces de luz a través de un núcleo de vidrio de sílice, siendo inmune al ruido electromagnético y ofreciendo el mayor ancho de banda.',
      },
      {
        id: 'q-ic-5',
        question: '¿Qué es la Convergencia Tecnológica en el ámbito de las telecomunicaciones?',
        options: [
          'La integración de servicios de voz, video y datos sobre una misma infraestructura de red basada en IP con soporte de Calidad de Servicio (QoS).',
          'El uso exclusivo de líneas telefónicas analógicas antiguas.',
          'La separación física de cables para que el video nunca pase por un router.',
          'El bloqueo de protocolos inalámbricos en una empresa.',
        ],
        correctIndex: 0,
        explanation:
          'La convergencia tecnológica unifica voz (VoIP), video y datos en una sola red IP eficiente gestionada con políticas de QoS.',
      },
    ],
  },
];

export function getCourseBySlug(slug: string): CourseData | undefined {
  return getAllCourses().find((c) => c.slug === slug);
}

export function getCourseById(id: number): CourseData | undefined {
  return getAllCourses().find((c) => Number(c.id) === Number(id));
}

const CUSTOM_COURSES_KEY = 'iinicia_custom_courses_v1';
const DELETED_COURSES_KEY = 'iinicia_deleted_courses_v1';

export function getAllCourses(): CourseData[] {
  if (typeof window === 'undefined') return COURSES_CATALOG;
  try {
    const rawCustom = localStorage.getItem(CUSTOM_COURSES_KEY);
    const customList: CourseData[] = rawCustom ? JSON.parse(rawCustom) : [];

    const rawDeleted = localStorage.getItem(DELETED_COURSES_KEY);
    const deletedSlugs: string[] = rawDeleted ? JSON.parse(rawDeleted) : [];

    const combined = [...COURSES_CATALOG, ...customList];
    return combined.filter(
      (c) =>
        !deletedSlugs.includes(c.slug) &&
        !deletedSlugs.includes(String(c.id)),
    );
  } catch {
    return COURSES_CATALOG;
  }
}

export function createCustomCourse(params: {
  title: string;
  fullTitle?: string;
  code?: string;
  duration?: string;
  level?: string;
  instructor?: string;
  description?: string;
  image?: string;
  badge?: string;
  topicsText?: string;
}): CourseData {
  const existing = getAllCourses();
  const nextId =
    existing.length > 0
      ? Math.max(...existing.map((c) => Number(c.id) || 0)) + 1
      : 3;

  const baseSlug = params.title
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const slug = existing.some((c) => c.slug === baseSlug)
    ? `${baseSlug}-${nextId}`
    : baseSlug || `curso-${nextId}`;

  const rawTopics = (params.topicsText || '')
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean);

  const topics =
    rawTopics.length > 0
      ? rawTopics
      : [
          `Introducción y Fundamentos de ${params.title}`,
          `Arquitectura, Herramientas y Práctica de ${params.title}`,
          `Casos Reales e Implementación Profesional en ${params.title}`,
        ];

  const generatedLessons: Lesson[] = topics.map((topicTitle, idx) => ({
    id: `${slug}-les-${idx + 1}`,
    title: `1.${idx + 1} ${topicTitle}`,
    duration: '30 min',
    type: idx === 1 ? 'lab' : 'lesson',
    summary: `Estudio teórico-práctico sobre ${topicTitle} dentro del programa oficial de ${params.title}.`,
    content: [
      `Bienvenido a la unidad "${topicTitle}" del curso ${params.fullTitle || params.title} en Universidad IINICIA.`,
      params.description ||
        `En esta lección abordaremos los conceptos fundamentales, estándares actuales de la industria y mejores prácticas aplicables al entorno profesional.`,
      `Al finalizar esta unidad, asegúrate de registrar tus apuntes personales y marcar la lección como completada para avanzar hacia tu Certificación Digital I²NICIA.`,
    ],
    keyPoints: [
      `Dominio conceptual y técnico de: ${topicTitle}.`,
      `Aplicación práctica alineada al modelo educativo de Universidad IINICIA.`,
      `Preparación directa para la evaluación de certificación del curso.`,
    ],
    ...(idx === 1
      ? {
          interactivePrompt: {
            title: `Simulador Práctico — ${params.title}`,
            instruction: `Ejecuta el comando de verificación práctica para el laboratorio de ${params.title}:`,
            starterCode: `iinicia-lab --curso "${params.title}" --modulo "${topicTitle}" --verificar`,
            expectedKeywords: ['iinicia-lab'],
            successMessage: `¡Laboratorio de ${params.title} verificado correctamente! Todos los indicadores en estado óptimo.`,
            sampleOutputHeaders: ['Módulo Evaluado', 'Estado', 'Resultado'],
            sampleOutputRows: [
              [topicTitle, 'COMPLETADO', '100% Validado'],
              [params.title, 'ACTIVO', 'Sincronizado con Campus IINICIA'],
            ],
          },
        }
      : {}),
  }));

  const newCourse: CourseData = {
    id: nextId,
    slug,
    title: params.title.trim(),
    fullTitle: (params.fullTitle || params.title).trim(),
    category: 'Cursos',
    image: params.image || '/course-base-de-datos.png',
    badge: params.badge || 'Free',
    duration: params.duration || '20 Horas',
    level: params.level || 'Principiante a Intermedio',
    instructor:
      params.instructor ||
      'Docente Titular · Instituto de Innovación y Ciencias Aplicadas (IINICIA)',
    description:
      params.description ||
      `Curso teórico-práctico de ${params.title} diseñado para impulsar tu carrera con educación digital de calidad.`,
    objectives: topics.map((t) => `Dominar ${t} con enfoque práctico.`),
    modules: [
      {
        id: `mod-${slug}-1`,
        title: `Módulo Principal: ${params.title}`,
        description: `Unidades académicas y laboratorio interactivo de ${params.title}.`,
        lessons: generatedLessons,
      },
    ],
    finalQuiz: [
      {
        id: `q-${slug}-1`,
        question: `¿Cuál es el objetivo principal del curso "${params.title}" en Universidad IINICIA?`,
        options: [
          `Desarrollar competencias prácticas y profesionales en ${params.title} aplicables a entornos reales.`,
          'Únicamente memorizar fechas históricas sin aplicación técnica.',
          'Eliminar el uso de herramientas digitales en las organizaciones.',
          'Ninguna de las anteriores.',
        ],
        correctIndex: 0,
        explanation: `El programa de ${params.title} en IINICIA está orientado a transformar la teoría en práctica real.`,
      },
      {
        id: `q-${slug}-2`,
        question: `Dentro del temario de ${params.title}, ¿qué unidad forma parte esencial del programa?`,
        options: [
          topics[0],
          'Mecánica automotriz de vapor del siglo XVIII',
          'Alquimia medieval',
          'Astrología babilónica',
        ],
        correctIndex: 0,
        explanation: `"${topics[0]}" es uno de los pilares fundamentales establecidos en este curso.`,
      },
      {
        id: `q-${slug}-3`,
        question: `¿Qué requisito se debe cumplir para obtener el Certificado Digital Oficial de ${params.title}?`,
        options: [
          'Estudiar los módulos del curso y aprobar esta evaluación final con un puntaje mínimo de 70%.',
          'No responder ninguna pregunta del examen.',
          'Cerrar la sesión antes de enviar el examen.',
          'Dejar todas las lecciones en blanco.',
        ],
        correctIndex: 0,
        explanation:
          'Al obtener al menos 70% en la evaluación final se desbloquea de inmediato tu Certificado Oficial I²NICIA.',
      },
    ],
  };

  if (typeof window !== 'undefined') {
    const rawCustom = localStorage.getItem(CUSTOM_COURSES_KEY);
    const customList: CourseData[] = rawCustom ? JSON.parse(rawCustom) : [];
    localStorage.setItem(
      CUSTOM_COURSES_KEY,
      JSON.stringify([...customList, newCourse]),
    );

    // Ensure it's not marked as deleted
    const rawDeleted = localStorage.getItem(DELETED_COURSES_KEY);
    if (rawDeleted) {
      const deletedSlugs: string[] = JSON.parse(rawDeleted);
      localStorage.setItem(
        DELETED_COURSES_KEY,
        JSON.stringify(
          deletedSlugs.filter((s) => s !== slug && s !== String(nextId)),
        ),
      );
    }
  }

  return newCourse;
}

export function deleteCourseFromCatalog(slugOrId: string | number): CourseData[] {
  if (typeof window === 'undefined') return COURSES_CATALOG;
  const target = String(slugOrId);

  const rawCustom = localStorage.getItem(CUSTOM_COURSES_KEY);
  if (rawCustom) {
    const customList: CourseData[] = JSON.parse(rawCustom);
    const filteredCustom = customList.filter(
      (c) => c.slug !== target && String(c.id) !== target,
    );
    localStorage.setItem(CUSTOM_COURSES_KEY, JSON.stringify(filteredCustom));
  }

  const rawDeleted = localStorage.getItem(DELETED_COURSES_KEY);
  const deletedSlugs: string[] = rawDeleted ? JSON.parse(rawDeleted) : [];
  if (!deletedSlugs.includes(target)) {
    localStorage.setItem(
      DELETED_COURSES_KEY,
      JSON.stringify([...deletedSlugs, target]),
    );
  }

  return getAllCourses();
}


