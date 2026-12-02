import type { GameSpec, Roadmap, Subject } from '@hackaton/shared';

const quiz = (title: string, instructions: string, items: [string, string, string[]][]): GameSpec => ({
  type: 'quiz',
  title,
  instructions,
  durationSec: 180,
  difficulty: 'facil',
  items: items.map(([prompt, answer, options]) => ({ prompt, answer, options })),
});

/** Ruta de ejemplo para trabajar sin ANTHROPIC_API_KEY. */
export function mockRoadmap(subject: Subject, studentName: string): Roadmap {
  if (subject === 'MATEMATICAS') {
    return {
      subject,
      summary: `Ruta de ejemplo para ${studentName} (modo demo, sin IA).`,
      modules: [
        {
          title: 'Isla de las Sumas',
          objective: 'Sumar números hasta 20',
          lessons: [
            {
              concept: 'Sumas hasta 10',
              explanationKid: 'Sumar es juntar cosas para saber cuántas hay en total.',
              game: quiz('Junta las manzanas', 'Elige el resultado correcto', [
                ['2 + 3 = ?', '5', ['4', '5', '6']],
                ['4 + 4 = ?', '8', ['7', '8', '9']],
                ['6 + 1 = ?', '7', ['6', '7', '8']],
                ['5 + 5 = ?', '10', ['9', '10', '11']],
              ]),
            },
            {
              concept: 'Sumas hasta 20',
              explanationKid: 'Puedes contar desde el número más grande.',
              game: quiz('Cohete de sumas', 'Ayuda al cohete a despegar', [
                ['8 + 5 = ?', '13', ['12', '13', '14']],
                ['9 + 9 = ?', '18', ['17', '18', '19']],
                ['7 + 6 = ?', '13', ['11', '13', '15']],
                ['10 + 7 = ?', '17', ['16', '17', '18']],
              ]),
            },
          ],
        },
        {
          title: 'Bosque de las Restas',
          objective: 'Restar números hasta 20',
          lessons: [
            {
              concept: 'Restas hasta 10',
              explanationKid: 'Restar es quitar cosas y ver cuántas quedan.',
              game: quiz('Los pájaros se van', '¿Cuántos quedan?', [
                ['5 - 2 = ?', '3', ['2', '3', '4']],
                ['9 - 4 = ?', '5', ['4', '5', '6']],
                ['7 - 7 = ?', '0', ['0', '1', '7']],
                ['10 - 3 = ?', '7', ['6', '7', '8']],
              ]),
            },
          ],
        },
      ],
    };
  }
  return {
    subject,
    summary: `Ruta de ejemplo para ${studentName} (modo demo, sin IA).`,
    modules: [
      {
        title: 'Isla de las Sílabas',
        objective: 'Reconocer sílabas y formar palabras',
        lessons: [
          {
            concept: 'Sílabas directas',
            explanationKid: 'Las palabras se forman juntando pedacitos llamados sílabas.',
            game: quiz('Arma la palabra', 'Elige la sílaba que falta', [
              ['ca - _ (casa)', 'sa', ['sa', 'so', 'pa']],
              ['_ - lo (pelo)', 'pe', ['pa', 'pe', 'po']],
              ['me - _ (mesa)', 'sa', ['sa', 'la', 'ta']],
              ['_ - to (gato)', 'ga', ['go', 'ga', 'gu']],
            ]),
          },
          {
            concept: 'Contar sílabas',
            explanationKid: 'Aplaude cada vez que dices un pedacito de la palabra.',
            game: quiz('Aplausos', '¿Cuántas sílabas tiene?', [
              ['sol', '1', ['1', '2', '3']],
              ['luna', '2', ['1', '2', '3']],
              ['mariposa', '4', ['3', '4', '5']],
              ['pelota', '3', ['2', '3', '4']],
            ]),
          },
        ],
      },
      {
        title: 'Bosque de los Opuestos',
        objective: 'Reconocer antónimos',
        lessons: [
          {
            concept: 'Antónimos',
            explanationKid: 'Los opuestos son palabras que dicen lo contrario.',
            game: quiz('El espejo mágico', 'Elige lo contrario', [
              ['grande', 'pequeño', ['alto', 'pequeño', 'largo']],
              ['día', 'noche', ['tarde', 'sol', 'noche']],
              ['feliz', 'triste', ['triste', 'contento', 'alegre']],
              ['frío', 'caliente', ['helado', 'caliente', 'nieve']],
            ]),
          },
        ],
      },
    ],
  };
}
