/**
 * Tools that need a kind of model Parallax does not run yet (video in, masks, face identity,
 * upscalers). They are listed so screens can show them greyed out. They cannot run.
 */
import type { AppDef } from "../types";
import { app, input } from "./helpers";

const NOTE_VIDEO = "Necesita un modelo de edición de video. Va a llegar junto con las herramientas de video.";

function soon(id: string, name: string, category: AppDef["category"], pitch: string, tags: string[], note: string, result: AppDef["result"] = "image", inputs = [input("file", result === "video" ? "Video" : "Foto", "file")]): AppDef {
  return app({ id, name, category, pitch, tags, modelId: null, status: "soon", note, template: "", result, inputs });
}

export const soonApps: AppDef[] = [
  soon("upscale", "Escalar", "image-tool", "Mejora y agranda una imagen hasta 4 veces.", ["upscale", "enhance"], "Necesita un modelo de escalado."),
  soon("remove-background", "Quitar el fondo", "image-tool", "Recorta el sujeto y lo deja sobre un fondo transparente.", ["background", "cutout"], "Necesita un modelo de eliminación de fondo."),
  soon("face-swap", "Cambio de cara", "image-tool", "Pone una cara sobre otra foto.", ["face", "swap"], "Necesita un modelo de identidad facial."),
  soon("inpaint", "Pintar para editar", "image-tool", "Pintá sobre una zona y contá qué querés que aparezca ahí.", ["mask", "edit"], "Necesita un modelo que reciba una máscara."),
  soon("layers", "Separar en capas", "image-tool", "Divide una imagen en capas editables.", ["layers", "edit"], "Necesita un modelo de descomposición por capas."),
  soon("video-upscale", "Escalar video", "video-tool", "Hace un clip más nítido y más grande.", ["upscale", "video"], NOTE_VIDEO, "video"),
  soon("video-extend", "Alargar un clip", "video-tool", "Sigue un clip más allá de su último cuadro.", ["extend", "video"], NOTE_VIDEO, "video"),
  soon("video-face-swap", "Cambio de cara en video", "video-tool", "Reemplaza una cara a lo largo de todo un clip.", ["face", "swap", "video"], NOTE_VIDEO, "video"),
  soon("lip-sync", "Sincronizar labios", "video-tool", "Ajusta los labios de una persona a un audio nuevo.", ["voice", "talking"], "Necesita un modelo de sincronización labial.", "video"),
  soon("motion-transfer", "Transferir movimiento", "video-tool", "Copia los movimientos de un video y los aplica a tu personaje.", ["motion", "dance"], NOTE_VIDEO, "video"),
  soon("video-background", "Quitar el fondo de un video", "video-tool", "Recorta un sujeto en movimiento y lo separa de su fondo.", ["background", "video"], NOTE_VIDEO, "video"),
  soon("reframe", "Reencuadrar", "video-tool", "Cambia el formato de un clip sin perder la acción.", ["aspect", "video"], NOTE_VIDEO, "video"),
  soon("fps-boost", "Movimiento fluido", "video-tool", "Sube los cuadros por segundo de un clip para que se vea más fluido.", ["frame rate", "video"], NOTE_VIDEO, "video"),
];
