export const DIA_NOMBRES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miercoles",
  "Jueves",
  "Viernes",
  "Sabado",
] as const;

export type DiaNombre = (typeof DIA_NOMBRES)[number];

export interface Turno {
  id: number;
  open: boolean;

  apertura: string; // "HH:MM:SS"
  cierre: string; // "HH:MM:SS"
  es_24h: boolean;
  cruza_medianoche: boolean;
}

export interface ScheduleEntry {
  dia: number;
  nombre: DiaNombre;
  fecha: string; // "YYYY-MM-DD"
  turnos: Turno[];
}

export interface EstadoHorario {
  abierto: boolean;
  es_24h: boolean;
  cierra_en_minutos: number | null;
  abre_en_minutos: number | null;
  proximo_cierre: string | null; // "HH:MM"
  proxima_apertura: string | null; // "HH:MM"
}