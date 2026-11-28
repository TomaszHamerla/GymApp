import { TrainingPlan } from './workout.models';

export const DEFAULT_TRAINING_PLANS: TrainingPlan[] = [
  {
    id: 'fbw',
    name: 'FBW – Full Body Workout',
    tagline: 'Klasyczny plan ogólnorozwojowy na całe ciało',
    description: 'Najefektywniejszy plan siłowy angażujący wszystkie główne partie mięśniowe w jednej sesji. Idealny 3 razy w tygodniu.',
    level: 'Dla każdego',
    badgeColor: '#6366f1',
    estimatedMinutes: 60,
    exerciseNames: [
      'Przysiad ze sztangą',
      'Wyciskanie sztangi leżąc',
      'Martwy ciąg klasyczny',
      'Wyciskanie żołnierskie',
      'Wiosłowanie sztangą w opadzie'
    ]
  },
  {
    id: 'push',
    name: 'Push – Klatka, Barki i Triceps',
    tagline: 'Skupienie na mięśniach pchających',
    description: 'Dynamiczny trening skupiający się na rozbudowie mięśni klatki piersiowej, przedniej i bocznej części barków oraz tricepsów.',
    level: 'Średniozaawansowany',
    badgeColor: '#ec4899',
    estimatedMinutes: 55,
    exerciseNames: [
      'Wyciskanie sztangi leżąc',
      'Wyciskanie hantli na ławce skośnej',
      'Wyciskanie żołnierskie',
      'Wznosy hantli bokiem',
      'Pompki na poręczach (Dipy)',
      'Prostowanie ramion na wyciągu'
    ]
  },
  {
    id: 'pull',
    name: 'Pull – Plecy, Biceps i Tył Barku',
    tagline: 'Maksymalna szerokość i grubość pleców',
    description: 'Kompletny zestaw ćwiczeń ciągnących na plecy, najszerszy grzbietu, bicepsy oraz tylne aktony mięśni naramiennych.',
    level: 'Średniozaawansowany',
    badgeColor: '#0ea5e9',
    estimatedMinutes: 55,
    exerciseNames: [
      'Martwy ciąg klasyczny',
      'Podciąganie na drążku',
      'Wiosłowanie hantlem jednorącz',
      'Ściąganie wyciągu górnego',
      'Odwrotne rozpiętki w opadzie',
      'Uginanie ramion ze sztangą'
    ]
  },
  {
    id: 'legs-core',
    name: 'Legs & Core – Mocne Nogi i Brzuch',
    tagline: 'Solidna podstawa sylwetki i stabilizacja core',
    description: 'Intensywny trening nóg (czworogłowe, dwugłowe, pośladki, łydki) połączony ze stabilizacją głębokich mięśni brzucha.',
    level: 'Zaawansowany',
    badgeColor: '#10b981',
    estimatedMinutes: 50,
    exerciseNames: [
      'Przysiad ze sztangą',
      'Wypychanie na suwnicy',
      'Przysiady bułgarskie z hantlami',
      'Rumuński martwy ciąg',
      'Wspięcia na palce stojąc',
      'Plank (Deska)'
    ]
  },
  {
    id: 'upper',
    name: 'Upper Body – Kompleksowa Góra',
    tagline: 'Zbalansowany rozwój klatki, pleców i ramion',
    description: 'Harmonijne połączenie ćwiczeń na klatkę, plecy, barki oraz ramiona (biceps i triceps).',
    level: 'Średniozaawansowany',
    badgeColor: '#f59e0b',
    estimatedMinutes: 60,
    exerciseNames: [
      'Wyciskanie sztangi leżąc',
      'Podciąganie na drążku',
      'Wyciskanie hantli siedząc',
      'Wiosłowanie sztangą w opadzie',
      'Uginanie ramion z hantlami',
      'Wyciskanie francuskie leżąc'
    ]
  }
];
