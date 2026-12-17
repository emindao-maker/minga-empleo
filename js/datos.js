// Catálogos: opciones cerradas en vez de preguntas abiertas, como recomienda la tesis (§6.3).
export const CATEGORIAS = {
  limpieza: ['Limpieza y hogar', 'wash-machine', ['Limpiar casas u oficinas', 'Lavar y planchar', 'Organizar la casa', 'Limpieza de vidrios', 'Cuidar jardines']],
  cocina: ['Cocina y restaurante', 'tools-kitchen-2', ['Cocinar almuerzos', 'Ayudar en cocina', 'Atender mesas', 'Panadería', 'Parrilla y asados', 'Manejo higiénico de alimentos']],
  construccion: ['Construcción', 'wall', ['Albañilería', 'Pintar paredes', 'Poner cerámica', 'Fierrero', 'Plomería', 'Electricidad de casas', 'Leer planos']],
  agricultura: ['Campo y florícolas', 'plant-2', ['Siembra y cosecha', 'Cultivo de flores', 'Clasificar y empacar', 'Fumigar con protección', 'Cuidar animales', 'Ordeñar', 'Manejar motoguadaña']],
  ventas: ['Ventas y tiendas', 'building-store', ['Atender clientes', 'Vender en mostrador', 'Perchar productos', 'Vender por redes sociales', 'Manejar dinero y dar vuelto']],
  transporte: ['Conducir y entregar', 'truck-delivery', ['Conducir auto', 'Conducir moto', 'Conducir camión', 'Repartir pedidos', 'Usar mapas del celular', 'Mecánica básica']],
  cuidado: ['Cuidar personas', 'heart-handshake', ['Cuidar niños', 'Cuidar adultos mayores', 'Dar medicinas a la hora', 'Primeros auxilios', 'Ayudar con deberes']],
  seguridad: ['Guardia y seguridad', 'shield-check', ['Control de ingreso', 'Rondas de vigilancia', 'Manejar cámaras', 'Escribir informes']],
  costura: ['Costura y textil', 'needle-thread', ['Máquina recta', 'Máquina overlock', 'Cortar tela', 'Bordado', 'Arreglos de ropa', 'Tejido a mano']],
  oficina: ['Oficina y caja', 'cash-register', ['Manejo de caja', 'Archivar documentos', 'Contestar teléfono', 'Word y Excel', 'Facturación electrónica']],
  belleza: ['Belleza', 'scissors', ['Cortar cabello', 'Tinturar', 'Manicure y pedicure', 'Barbería', 'Maquillaje']],
  mecanica: ['Mecánica y técnica', 'tool', ['Mecánica de autos', 'Mecánica de motos', 'Soldadura', 'Reparar electrodomésticos', 'Refrigeración', 'Reparar celulares']],
  turismo: ['Hotel y turismo', 'bed', ['Recepción', 'Arreglar habitaciones', 'Guiar turistas', 'Tomar reservas']],
  bodega: ['Carga y bodega', 'forklift', ['Cargar y descargar', 'Empacar', 'Hacer inventario', 'Manejar montacargas']],
  educacion: ['Enseñanza', 'school', ['Dar clases', 'Nivelar estudiantes', 'Trabajar con niños', 'Enseñar un oficio']],
  salud: ['Salud', 'stethoscope', ['Auxiliar de enfermería', 'Tomar signos vitales', 'Poner inyecciones', 'Atender en farmacia']],
  computacion: ['Computación', 'device-laptop', ['Ingresar datos', 'Arreglar computadoras', 'Diseño gráfico', 'Hacer páginas web', 'Redes e internet']],
  otros: ['Otros trabajos', 'dots-circle-horizontal', ['Trabajar en equipo', 'Aprender rápido', 'Puntualidad', 'Resolver problemas']],
};
export const TIPOS = { fijo: ['Trabajo fijo', 'amarillo'], medio: ['Medio tiempo', 'verde'], temporal: ['Por temporada', 'celeste'], cachuelo: ['Cachuelo', 'rosado'] };
export const UNIDADES = { mes: 'al mes', quincena: 'a la quincena', semana: 'a la semana', dia: 'al día', hora: 'la hora', obra: 'por la obra', convenir: 'A convenir' };
export const EDUCACION = { ninguna: 'No fui a la escuela', primaria: 'Escuela (primaria)', basica: 'Hasta décimo año', bachillerato: 'Bachiller', tecnico: 'Técnico o tecnólogo', universidad_inc: 'Universidad sin terminar', universidad: 'Universidad terminada' };
export const LICENCIAS = { '': 'No tengo', A: 'A · motos', B: 'B · autos', C: 'C · taxis y camionetas', D: 'D · buses', E: 'E · camiones pesados', F: 'F · adaptada', G: 'G · maquinaria' };
export const IDIOMAS = ['Español', 'Kichwa', 'Shuar', 'Inglés', 'Otro idioma'];
export const HORARIOS = ['Tiempo completo', 'Medio tiempo', 'Fines de semana', 'Noches', 'Por días'];
export const MODALIDAD = { presencial: 'Presencial', en_linea: 'En línea', mixta: 'Presencial y en línea' };
export const TIPO_ORG = { fundacion: 'Fundación u ONG', instituto: 'Instituto o academia', publica: 'Institución pública', comunidad: 'Comunidad o parroquia', empresa: 'Empresa' };
export const ESTADOS = { enviada: 'Enviada', vista: 'Ya la vieron', llamar: 'Te van a contactar', no: 'Esta vez no' };
const C = {
  Azuay: 'Cuenca,Camilo Ponce Enríquez,Chordeleg,El Pan,Girón,Guachapala,Gualaceo,Nabón,Oña,Paute,Pucará,San Fernando,Santa Isabel,Sevilla de Oro,Sígsig',
  Bolívar: 'Guaranda,Caluma,Chillanes,Chimbo,Echeandía,Las Naves,San Miguel', Cañar: 'Azogues,Biblián,Cañar,Déleg,El Tambo,La Troncal,Suscal',
  Carchi: 'Tulcán,Bolívar,Espejo,Mira,Montúfar,San Pedro de Huaca', Chimborazo: 'Riobamba,Alausí,Chambo,Chunchi,Colta,Cumandá,Guamote,Guano,Pallatanga,Penipe',
  Cotopaxi: 'Latacunga,La Maná,Pangua,Pujilí,Salcedo,Saquisilí,Sigchos', 'El Oro': 'Machala,Arenillas,Atahualpa,Balsas,Chilla,El Guabo,Huaquillas,Las Lajas,Marcabelí,Pasaje,Piñas,Portovelo,Santa Rosa,Zaruma',
  Esmeraldas: 'Esmeraldas,Atacames,Eloy Alfaro,Muisne,Quinindé,Rioverde,San Lorenzo', Galápagos: 'San Cristóbal,Isabela,Santa Cruz',
  Guayas: 'Guayaquil,Alfredo Baquerizo Moreno,Balao,Balzar,Colimes,Coronel Marcelino Maridueña,Daule,Durán,El Empalme,El Triunfo,General Antonio Elizalde,Isidro Ayora,Lomas de Sargentillo,Milagro,Naranjal,Naranjito,Nobol,Palestina,Pedro Carbo,Playas,Salitre,Samborondón,Santa Lucía,Simón Bolívar,Yaguachi',
  Imbabura: 'Ibarra,Antonio Ante,Cotacachi,Otavalo,Pimampiro,Urcuquí', Loja: 'Loja,Calvas,Catamayo,Celica,Chaguarpamba,Espíndola,Gonzanamá,Macará,Olmedo,Paltas,Pindal,Puyango,Quilanga,Saraguro,Sozoranga,Zapotillo',
  'Los Ríos': 'Babahoyo,Baba,Buena Fe,Mocache,Montalvo,Palenque,Puebloviejo,Quevedo,Quinsaloma,Urdaneta,Valencia,Ventanas,Vinces',
  Manabí: 'Portoviejo,Bolívar,Chone,El Carmen,Flavio Alfaro,Jama,Jaramijó,Jipijapa,Junín,Manta,Montecristi,Olmedo,Paján,Pedernales,Pichincha,Puerto López,Rocafuerte,San Vicente,Santa Ana,Sucre,Tosagua,24 de Mayo',
  'Morona Santiago': 'Morona (Macas),Gualaquiza,Huamboya,Limón Indanza,Logroño,Pablo Sexto,Palora,San Juan Bosco,Santiago,Sevilla Don Bosco,Sucúa,Taisha,Tiwintza', Napo: 'Tena,Archidona,Carlos Julio Arosemena Tola,El Chaco,Quijos',
  Orellana: 'Francisco de Orellana (Coca),Aguarico,La Joya de los Sachas,Loreto', Pastaza: 'Pastaza (Puyo),Arajuno,Mera,Santa Clara', Pichincha: 'Quito,Cayambe,Mejía,Pedro Moncayo,Pedro Vicente Maldonado,Puerto Quito,Rumiñahui,San Miguel de los Bancos',
  'Santa Elena': 'Santa Elena,La Libertad,Salinas', 'Santo Domingo de los Tsáchilas': 'Santo Domingo,La Concordia', Sucumbíos: 'Lago Agrio,Cascales,Cuyabeno,Gonzalo Pizarro,Putumayo,Shushufindi,Sucumbíos',
  Tungurahua: 'Ambato,Baños de Agua Santa,Cevallos,Mocha,Patate,Pelileo,Píllaro,Quero,Tisaleo', 'Zamora Chinchipe': 'Zamora,Centinela del Cóndor,Chinchipe,El Pangui,Nangaritza,Palanda,Paquisha,Yacuambi,Yantzaza',
};
export const CANTONES = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, v.split(',')]));
export const PROVINCIAS = Object.keys(C);
// Salario básico unificado: 482 en 2026 (Acuerdo MDT-2025-195) y 500 desde el 1 de enero de 2027 (Decreto Ejecutivo 538).
export const sbu = (f = new Date()) => (f.getFullYear() >= 2027 ? 500 : 482);
