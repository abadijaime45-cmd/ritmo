/* Catálogo de ejercicios de gimnasio por grupo muscular. Solo se guardan los que se usan.
   Formato: «Nombre en español|Nombre en inglés», y al final «|t» si se mide en segundos o «|c» si son minutos y distancia. */
const GRUPOS = [['pecho', 'Pecho', 'Chest'], ['espalda', 'Espalda', 'Back'], ['hombros', 'Hombros', 'Shoulders'], ['biceps', 'Bíceps', 'Biceps'], ['triceps', 'Tríceps', 'Triceps'], ['antebrazo', 'Antebrazo', 'Forearms'], ['cuadriceps', 'Cuádriceps', 'Quads'], ['femoral', 'Femoral', 'Hamstrings'], ['gluteo', 'Glúteo', 'Glutes'], ['pantorrilla', 'Pantorrilla', 'Calves'], ['abdomen', 'Abdomen', 'Abs'], ['completo', 'Cuerpo completo', 'Full body'], ['cardio', 'Cardio', 'Cardio'], ['otros', 'Otros', 'Other']];
const CATALOGO = Object.entries({
  pecho: `Press de banca|Bench press
Press inclinado con barra|Incline bench press
Press declinado con barra|Decline bench press
Press de banca con mancuernas|Dumbbell bench press
Press inclinado con mancuernas|Incline dumbbell press
Press declinado con mancuernas|Decline dumbbell press
Press de pecho en máquina|Machine chest press
Press inclinado en máquina|Incline machine press
Press de banca en Smith|Smith machine bench press
Press inclinado en Smith|Smith machine incline press
Aperturas con mancuernas|Dumbbell flyes
Aperturas inclinadas con mancuernas|Incline dumbbell flyes
Aperturas en máquina|Pec deck / Machine fly
Cruce de poleas|Cable crossover
Cruce de poleas de abajo arriba|Low-to-high cable fly
Cruce de poleas de arriba abajo|High-to-low cable fly
Press de pecho en polea|Cable chest press
Pullover con mancuerna|Dumbbell pullover
Press apretando mancuernas|Dumbbell squeeze press
Press Svend|Svend press
Fondos para pecho|Chest dips
Flexiones|Push-ups
Flexiones inclinadas|Incline push-ups
Flexiones declinadas|Decline push-ups`,
  espalda: `Dominadas|Pull-ups
Dominadas supinas|Chin-ups
Dominadas neutras|Neutral-grip pull-ups
Dominadas asistidas|Assisted pull-ups
Jalón al pecho|Lat pulldown
Jalón con agarre cerrado|Close-grip lat pulldown
Jalón con agarre supino|Reverse-grip lat pulldown
Jalón a un brazo|Single-arm lat pulldown
Jalón con brazos rectos|Straight-arm pulldown
Remo con barra|Barbell row
Remo Pendlay|Pendlay row
Remo supino con barra|Reverse-grip barbell row
Remo con mancuerna|Dumbbell row
Remo con apoyo en el pecho|Chest-supported row
Remo en polea|Seated cable row
Remo a un brazo en polea|Single-arm cable row
Remo en máquina|Machine row
Remo en barra T|T-bar row
Remo Meadows|Meadows row
Remo invertido|Inverted row
Peso muerto|Deadlift
Peso muerto desde bloques|Rack pull
Hiperextensiones|Back extension
Buenos días con barra|Good morning
Encogimientos con barra|Barbell shrugs
Encogimientos con mancuernas|Dumbbell shrugs`,
  hombros: `Press militar|Overhead press
Press militar sentado|Seated barbell press
Press de hombros con mancuernas|Dumbbell shoulder press
Press Arnold|Arnold press
Press de hombros en máquina|Machine shoulder press
Press de hombros en Smith|Smith machine shoulder press
Press con impulso|Push press
Press landmine|Landmine press
Elevaciones laterales|Lateral raises
Elevaciones laterales en polea|Cable lateral raises
Elevaciones laterales en máquina|Machine lateral raises
Elevaciones frontales con mancuernas|Dumbbell front raises
Elevaciones frontales con disco|Plate front raises
Elevaciones frontales en polea|Cable front raises
Pájaros con mancuernas|Rear delt flyes
Pájaros en máquina|Reverse pec deck
Pájaros en polea|Cable rear delt fly
Face pull|Face pulls
Remo al mentón|Upright row
Rotación externa en polea|Cable external rotation
Flexiones en pica|Pike push-ups`,
  biceps: `Curl de bíceps|Barbell curl
Curl con barra Z|EZ-bar curl
Curl con mancuernas|Dumbbell curl
Curl alterno con mancuernas|Alternating dumbbell curl
Curl martillo|Hammer curl
Curl martillo con cuerda|Rope hammer curl
Curl inclinado con mancuernas|Incline dumbbell curl
Curl predicador|Preacher curl
Curl predicador en máquina|Machine preacher curl
Curl concentrado|Concentration curl
Curl araña|Spider curl
Curl en polea|Cable curl
Curl en polea alta|High cable curl
Curl Bayesian|Bayesian cable curl
Curl Zottman|Zottman curl
Curl en máquina|Machine bicep curl`,
  triceps: `Extensión de tríceps en polea|Triceps pushdown
Extensión de tríceps con cuerda|Rope pushdown
Extensión de tríceps a un brazo|Single-arm pushdown
Extensión sobre la cabeza en polea|Overhead cable extension
Extensión sobre la cabeza con mancuerna|Overhead dumbbell extension
Press francés|Skull crushers
Press francés con mancuernas|Dumbbell skull crushers
Press de banca con agarre cerrado|Close-grip bench press
Fondos|Triceps dips
Fondos en banco|Bench dips
Fondos en máquina|Machine dips
Patada de tríceps|Triceps kickback
Patada de tríceps en polea|Cable kickback
Flexiones diamante|Diamond push-ups
Press JM|JM press`,
  antebrazo: `Curl de muñeca|Wrist curl
Curl de muñeca inverso|Reverse wrist curl
Curl inverso con barra|Reverse barbell curl
Rodillo de muñeca|Wrist roller
Pinza de mano|Hand gripper
Pinza con disco|Plate pinch|t
Colgarse de la barra|Dead hang|t`,
  cuadriceps: `Sentadilla|Squat
Sentadilla frontal|Front squat
Sentadilla en Smith|Smith machine squat
Sentadilla hack|Hack squat
Sentadilla goblet|Goblet squat
Sentadilla búlgara|Bulgarian split squat
Sentadilla dividida|Split squat
Sentadilla pendulum|Pendulum squat
Sentadilla con cinturón|Belt squat
Sentadilla sissy|Sissy squat
Sentadilla con peso corporal|Bodyweight squat
Sentadilla a una pierna|Pistol squat
Prensa de piernas|Leg press
Prensa a una pierna|Single-leg press
Extensión de cuádriceps|Leg extension
Extensión a una pierna|Single-leg extension
Zancadas|Lunges
Zancadas caminando|Walking lunges
Zancadas hacia atrás|Reverse lunges
Subida al cajón|Step-ups
Sentadilla isométrica|Wall sit|t`,
  femoral: `Peso muerto rumano|Romanian deadlift
Peso muerto rumano con mancuernas|Dumbbell Romanian deadlift
Peso muerto rumano a una pierna|Single-leg Romanian deadlift
Peso muerto piernas rígidas|Stiff-leg deadlift
Curl femoral|Leg curl
Curl femoral acostado|Lying leg curl
Curl femoral sentado|Seated leg curl
Curl femoral de pie|Standing leg curl
Curl femoral con pelota|Swiss ball leg curl
Curl nórdico|Nordic curl
Glute-ham raise|GHR`,
  gluteo: `Hip thrust|Barbell hip thrust
Hip thrust en máquina|Machine hip thrust
Hip thrust a una pierna|Single-leg hip thrust
Puente de glúteo|Glute bridge
Patada de glúteo en polea|Cable glute kickback
Patada de glúteo en máquina|Machine glute kickback
Abducción en máquina|Hip abduction machine
Abducción en polea|Cable hip abduction
Aducción en máquina|Hip adduction machine
Aducción en polea|Cable hip adduction
Peso muerto sumo|Sumo deadlift
Sentadilla sumo|Sumo squat
Pull-through en polea|Cable pull-through
Zancada cruzada|Curtsy lunge
Caminata lateral con banda|Banded lateral walk`,
  pantorrilla: `Elevación de gemelos|Calf raises
Elevación de gemelos de pie en máquina|Standing calf raise machine
Elevación de gemelos sentado|Seated calf raise
Elevación de gemelos en prensa|Leg press calf raise
Elevación de gemelos en Smith|Smith machine calf raise
Elevación de gemelos a una pierna|Single-leg calf raise
Elevación de gemelos inclinado|Donkey calf raise
Elevación de tibial|Tibialis raise`,
  abdomen: `Abdominales|Crunches
Abdominales completos|Sit-ups
Abdominales declinados|Decline sit-ups
Abdominales en polea|Cable crunch
Abdominales en máquina|Machine crunch
Abdominales en bicicleta|Bicycle crunches
Abdominales inversos|Reverse crunches
Abdominales en V|V-ups
Elevación de piernas colgado|Hanging leg raise
Elevación de rodillas colgado|Hanging knee raise
Elevación de piernas en silla romana|Captain's chair leg raise
Elevación de piernas acostado|Lying leg raise
Rueda abdominal|Ab wheel rollout
Giros rusos|Russian twists
Leñador en polea|Cable woodchopper
Press Pallof|Pallof press
Inclinación lateral con mancuerna|Dumbbell side bend
Bicho muerto|Dead bug
Tocar los pies|Toe touches
Dragon flag|Dragon flag
Plancha|Plank|t
Plancha lateral|Side plank|t
Hollow hold|Hollow body hold|t
Escaladores|Mountain climbers|t`,
  completo: `Cargada de potencia|Power clean
Cargada y envión|Clean and jerk
Arranque|Snatch
Thruster|Thrusters
Swing con pesa rusa|Kettlebell swing
Cargada con pesa rusa|Kettlebell clean
Arranque con pesa rusa|Kettlebell snatch
Levantamiento turco|Turkish get-up
Peso muerto con barra hexagonal|Trap bar deadlift
Balón a la pared|Wall balls
Azotar el balón|Ball slams
Burpees|Burpees
Saltos al cajón|Box jumps
Muscle-up|Muscle-ups
Caminata del granjero|Farmer's walk|t
Cuerdas de batalla|Battle ropes|t
Empuje de trineo|Sled push|t
Arrastre de trineo|Sled pull|t`,
  cardio: `Carrera|Running|c
Correr en cinta|Treadmill run|c
Caminar en cinta|Treadmill walk|c
Caminar en cinta inclinada|Incline treadmill walk|c
Bicicleta|Stationary bike|c
Bicicleta de aire|Assault bike|c
Clase de spinning|Spinning|c
Elíptica|Elliptical|c
Escaladora|StairMaster|c
Máquina de remo|Rowing machine|c
Máquina de esquí|SkiErg|c
Natación|Swimming|c
Saltar la cuerda|Jump rope|c`
}).flatMap(([group, text]) => text.split('\n').map(l => { const [name, en, k] = l.split('|'); return { name, en, group, kind: k === 't' ? 'time' : k === 'c' ? 'cardio' : 'strength' }; }));

const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); // para comparar sin tildes ni mayúsculas
const CAT = new Map(); // se busca igual por el nombre en español o en inglés
CATALOGO.forEach(c => { CAT.set(plain(c.name), c); }); CATALOGO.forEach(c => { if (!CAT.has(plain(c.en))) CAT.set(plain(c.en), c); });
const findCat = name => CAT.get(plain(name).trim());
const groupOf = e => e.group || (findCat(e.name) || { group: e.kind === 'cardio' ? 'cardio' : 'otros' }).group;
const groupName = g => (GRUPOS.find(x => x[0] === g) || GRUPOS[GRUPOS.length - 1])[1];
// Ejercicio del catálogo listo para guardar. El identificador es fijo para que dos dispositivos no lo dupliquen.
function fromCatalog(c) {
  const st = c.kind === 'strength';
  return { id: 'gym-' + plain(c.name).replace(/[^a-z0-9]+/g, '-'), name: c.name, kind: c.kind, group: c.group, repMin: st ? 8 : null, repMax: st ? 12 : null, increment: st ? 2.5 : null };
}
