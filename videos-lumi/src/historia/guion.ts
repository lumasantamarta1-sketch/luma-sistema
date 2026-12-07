/**
 * Guion de «La historia de Marcela», narrado con la voz del dueño de ADVANCE.
 * Cada línea tiene su inicio y fin en frames (30 fps). Cuando llegue la grabación
 * real, se ajustan estos tiempos a las pausas del audio y todo el video se mueve con ellos.
 */
export type Linea = {desde: number; hasta: number; texto: string};

export const GUION: Linea[] = [
  {desde: 12, hasta: 140, texto: 'Les quiero contar la historia de Marcela.'},
  {desde: 155, hasta: 252, texto: 'Marcela tiene un salón de belleza en Barranquilla.'},
  {desde: 256, hasta: 355, texto: 'Atendía todo el día… y de noche contestaba WhatsApp hasta la medianoche.'},
  {desde: 366, hasta: 456, texto: 'Cuando por fin respondía, la clienta ya había agendado en otro lado.'},
  {desde: 462, hasta: 535, texto: 'Eran 12 citas al mes.'},
  {desde: 546, hasta: 602, texto: 'Entonces llegó Lumi.'},
  {desde: 606, hasta: 745, texto: 'Ahora responde en segundos, da los precios y agenda la cita sola.'},
  {desde: 756, hasta: 860, texto: 'El primer mes pasó de 12 a 31 citas.'},
  {desde: 866, hasta: 955, texto: 'Y Marcela, por fin, duerme tranquila.'},
  {desde: 966, hasta: 1062, texto: 'En ADVANCE creamos tecnología que te devuelve tu tiempo.'},
  {desde: 1066, hasta: 1136, texto: 'Tu negocio puede ser el siguiente. Escríbenos.'},
];

// Escenas (frames donde empieza cada una)
export const ESC = {intro: 0, noche: 150, perdida: 360, lumi: 540, resultado: 750, cierre: 960, fin: 1150};
