import os, json

PAIRS = [
 ("Method not allowed. Send JSON-RPC with POST.", "Método no permitido. Mandá JSON-RPC con POST."),
 ("Runs on a Hermes agent.", "Corre sobre un agente Hermes."),
 ("Stills from text and references", "Imágenes fijas a partir de texto y referencias"),
 ("Shots from text, frames and references", "Tomas a partir de texto, fotogramas y referencias"),
 ("One-click tools built on the models", "Herramientas de un clic sobre los modelos"),
 ("A video editing model. It arrives with the video tools.", "Un modelo de edición de video. Llega con las herramientas de video."),
 ("Generation is paused on this account. Contact support.", "La generación está pausada en esta cuenta. Contactá a soporte."),
 ("You have reached your spending limit for now. Try again later.", "Llegaste a tu límite de gasto por ahora. Probá más tarde."),
 ("This request could not be sent. Try different settings.", "No se pudo enviar la solicitud. Probá con otros ajustes."),
 ("For heavy video and batch work.", "Para video pesado y trabajo por lotes."),
 ("Search now looks through models, your files, your generations, folders and public posts at once. Press the search button or start typing on any page.", "La búsqueda ahora recorre modelos, tus archivos, tus generaciones, carpetas y publicaciones públicas a la vez. Apretá el botón de búsqueda o empezá a escribir en cualquier página."),
 ("Know when your work is done", "Enterate cuando tu trabajo esté listo"),
 ("You get a notice when a generation finishes or fails, and a heads-up before your credits run out. Choose which ones you want in notification settings.", "Recibís un aviso cuando una generación termina o falla, y un aviso previo cuando estás por quedarte sin créditos. Elegí cuáles querés en los ajustes de notificaciones."),
 ("See the price before you press Generate", "Mirá el precio antes de apretar Generar"),
 ("Every studio shows the exact credit cost for your settings as you change them. Failed generations always give their credits back.", "Cada estudio muestra el costo exacto en créditos según tus ajustes mientras los cambiás. Las generaciones fallidas siempre devuelven los créditos."),
 ("Files you brought in", "Archivos que trajiste"),
 ("Forget what you searched for", "Olvidá lo que buscaste"),
 ("Start as a guest with free credits", "Empezá como invitado con créditos gratis"),
 ("A generation is ready", "Una generación está lista"),
 ("A generation did not finish", "Una generación no terminó"),
 ("Someone commented on your post", "Alguien comentó tu publicación"),
 ("1 keeps close to the photo, 5 reinvents it.", "1 se mantiene cerca de la foto, 5 la reinventa."),
 ("Product in a scene", "Producto en una escena"),
 ("The garment, on a person or laid flat.", "La prenda, puesta en una persona o extendida."),
 ("Put me in the picture", "Poneme en la foto"),
 ("A clear photo of the person.", "Una foto clara de la persona."),
 ("How far the camera circles the subject.", "Cuánto gira la cámara alrededor del sujeto."),
 ("More of the beach and the sea", "Más playa y mar"),
 ("A neon-lit street in the rain", "Una calle de neón bajo la lluvia"),
 ("The people in the background", "La gente del fondo"),
 ("On a model", "Sobre una modelo"),
 ("Two to five images to combine.", "De dos a cinco imágenes para combinar."),
 ("The cat wearing the jacket in the city", "El gato con la campera en la ciudad"),
 ("Optional. Put yourself on the thumbnail.", "Opcional. Ponete en la miniatura."),
 ("You, your pet or a drawn character.", "Vos, tu mascota o un personaje dibujado."),
 ("A cat tries to catch the moon", "Un gato intenta atrapar la luna"),
 ("A swallow carrying a key", "Una golondrina que lleva una llave"),
 ("Welcome to the show.", "Bienvenidos al show."),
 ("Bring a photo to life", "Dale vida a una foto"),
 ("Her hair in the wind, waves behind", "El pelo al viento, olas de fondo"),
 ("The flower blooms as the camera rises", "La flor florece mientras la cámara sube"),
 ("Optional. Lip-sync to this recording instead.", "Opcional. Sincronizá los labios con esta grabación."),
 ("Hi! Here is what's new this week...", "¡Hola! Esto es lo nuevo de la semana..."),
 ("A vast city in the clouds", "Una ciudad enorme entre las nubes"),
 ("Steam rising from the cup", "Vapor que sale de la taza"),
 ("A lighthouse keeper finds a glowing bottle", "Un farero encuentra una botella que brilla"),
 ("Picks the model for you.", "Elige el modelo por vos."),
 ("Fast and capable for everyday work.", "Rápido y capaz para el trabajo de todos los días."),
 ("Shows the model, prompt and price, and waits for your yes before spending credits.", "Muestra el modelo, la instrucción y el precio, y espera tu ok antes de gastar créditos."),
 ("List recent messages in the inbox.", "Listá los mensajes recientes de la bandeja."),
 ("Post to channels and read threads.", "Publicá en canales y leé hilos."),
 ("Post a message to a channel.", "Publicá un mensaje en un canal."),
 ("Share a file with someone.", "Compartí un archivo con alguien."),
 ("Track work in tasks and boards.", "Seguí el trabajo en tareas y tableros."),
 ("The turn key from this message's instructions. Required on every call.", "La clave de turno de las instrucciones de este mensaje. Obligatoria en cada llamada."),
 ("Keeps colours, type and tone consistent across everything you make.", "Mantiene colores, tipografía y tono consistentes en todo lo que hacés."),
 ("Script, voiceover and visuals for a 30-second explainer.", "Guion, locución e imágenes para un explicativo de 30 segundos."),
 ("Looks things up on the cloud computer and writes a short brief.", "Busca cosas en la computadora en la nube y escribe un informe breve."),
 ("Scores a scene with a matching music track.", "Musicaliza una escena con un tema que le pega."),
 ("to send email for you", "para mandar correos por vos"),
 ("This reply was interrupted by a restart. Send your message again to continue.", "Esta respuesta se cortó por un reinicio. Mandá tu mensaje otra vez para seguir."),
 ("The scheduled run could not start.", "La corrida programada no pudo arrancar."),
 ("This reply took too long and was stopped.", "Esta respuesta tardó demasiado y se detuvo."),
 ("Something went wrong with this reply. Try again.", "Algo salió mal con esta respuesta. Probá de nuevo."),
 ("I stopped after the most steps one reply may take. Say 'continue' to keep going.", "Me detuve al llegar al máximo de pasos de una respuesta. Decí 'continuá' para seguir."),
 ("The assistant declined this request.", "El asistente rechazó esta solicitud."),
 ("Model id from list_models. Optional when kind is given.", "Id del modelo según list_models. Opcional si indicás kind."),
 ("Used to pick a default model when modelId is empty.", "Se usa para elegir un modelo por defecto cuando modelId está vacío."),
 ("The generation could not start.", "La generación no pudo arrancar."),
 ("List the media models Parallax can run, optionally by kind.", "Listá los modelos de medios que Parallax puede correr, opcionalmente por tipo."),
 ("Price a generation in credits without starting it.", "Calculá el precio de una generación en créditos sin arrancarla."),
 ("Search the member's own files (uploads and generations) by words in the title or prompt.", "Buscá en los archivos del miembro (subidas y generaciones) por palabras del título o la instrucción."),
 ("Get details of one of the member's files by id.", "Traé el detalle de un archivo del miembro por id."),
 ("List apps the member can connect, and which are connected.", "Listá las apps que el miembro puede conectar y cuáles están conectadas."),
 ("Ask the member to connect an app. Shows them a card with a sign-in link. Their app tools appear after they connect.", "Pedile al miembro que conecte una app. Le mostrás una tarjeta con un enlace de inicio de sesión. Sus herramientas de la app aparecen después de conectar."),
 ("Save a lasting fact or preference about the member for future chats.", "Guardá un dato o preferencia duradera sobre el miembro para próximas charlas."),
 ("Ask the member a question with a few choices and wait for the answer.", "Hacé una pregunta al miembro con algunas opciones y esperá la respuesta."),
 ("Schedule a prompt to run again every N minutes in its own chat (at least 60). The member must approve.", "Programá una instrucción para que se repita cada N minutos en su propio chat (mínimo 60). El miembro tiene que aprobarlo."),
 ("Control values by control id, from get_model. Missing values use the defaults.", "Valores de los controles por id, según get_model. Los que falten usan los valores por defecto."),
 ("The cursor of the last item already seen.", "El cursor del último ítem que ya viste."),
 ("Lists the models Parallax can run. Filter by kind: image, video, audio or music.", "Lista los modelos que Parallax puede correr. Filtrá por tipo: imagen, video, audio o música."),
 ("One model with its controls (and their allowed values) and media slots.", "Un modelo con sus controles (y sus valores permitidos) y sus ranuras de medios."),
 ("Prices a generation without running it, and says whether the balance covers it.", "Cotiza una generación sin correrla y dice si el saldo alcanza."),
 ("Starts a generation and spends credits. Returns at once with status queued; poll get_generation for the result.", "Arranca una generación y gasta créditos. Devuelve al toque con estado queued; consultá get_generation para el resultado."),
 ("One generation: its status and, when it succeeded, links to its files.", "Una generación: su estado y, si salió bien, los enlaces a sus archivos."),
 ("Uploaded and generated files, newest first. Use a file id in a generation's inputs.", "Archivos subidos y generados, del más nuevo al más viejo. Usá un id de archivo en los inputs de una generación."),
 ("The credit balance (in millicredits and formatted) and the plan.", "El saldo de créditos (en milicréditos y formateado) y el plan."),
 ("Make images, video and audio with Parallax from your own code.", "Creá imágenes, video y audio con Parallax desde tu propio código."),
 ("Authenticate with ", "Autenticá con "),
 ("create keys in your account.", "creá claves en tu cuenta."),
 ("The `cursor` of the last item of the previous page.", "El `cursor` del último ítem de la página anterior."),
 ("Control values by control id. Missing or invalid values fall back to the control's default.", "Valores de los controles por id. Los valores faltantes o inválidos caen al default del control."),
 ("Media slots: `{ slotId: [fileId, ...] }`. Files must belong to the key's owner.", "Ranuras de medios: `{ slotId: [fileId, ...] }`. Los archivos tienen que ser del dueño de la clave."),
 ("Only models of this kind.", "Sólo modelos de este tipo."),
 ("Only models that can run right now.", "Sólo modelos que pueden correr ahora."),
 ("One model with its controls and media slots", "Un modelo con sus controles y ranuras de medios"),
 ("Same body as POST /v1/generations. Nothing is queued and no credits move. File ids in `inputs` are only counted.", "Mismo cuerpo que POST /v1/generations. No se encola nada ni se mueven créditos. Los ids de archivo en `inputs` sólo se cuentan."),
 ("Validates, prices and queues the draft, holding its credits. Returns one generation per result unless the model returns several results per call.", "Valida, cotiza y encola el borrador, reteniendo sus créditos. Devuelve una generación por resultado, salvo que el modelo devuelva varios resultados por llamada."),
 ("Up to 200 characters. Repeating a request with the same key within 24 hours returns the first answer instead of starting again.", "Hasta 200 caracteres. Si repetís un pedido con la misma clave dentro de 24 horas, devuelve la primera respuesta en vez de arrancar de nuevo."),
 ("`active` is queued and running only.", "`active` es sólo en cola y corriendo."),
 ("Cancel a queued generation and return its credits", "Cancelá una generación en cola y devolvé sus créditos"),
 ("Upload a file to use as an input", "Subí un archivo para usarlo como entrada"),
 ("This is a test event from Parallax.", "Este es un evento de prueba de Parallax."),
 ("The product alone, lit like a studio photo, ready for a feed post.", "El producto solo, iluminado como foto de estudio, listo para el feed."),
 ("The product in use, in a real-looking everyday setting.", "El producto en uso, en un ambiente cotidiano real."),
 ("A split image: the problem on the left, life with the product on the right.", "Una imagen partida: el problema a la izquierda, la vida con el producto a la derecha."),
 ("A wide static banner with room on one side for a headline.", "Un banner ancho fijo con espacio a un lado para el titular."),
 ("A full-screen vertical image for stories, with safe space top and bottom.", "Una imagen vertical a pantalla completa para historias, con margen seguro arriba y abajo."),
 ("Hands open the package and reveal the product. Short vertical video with sound.", "Unas manos abren el paquete y muestran el producto. Video vertical corto con sonido."),
 ("A selfie-style clip of someone showing the product to camera, like a customer review.", "Un clip estilo selfie de alguien mostrando el producto a cámara, como una reseña de cliente."),
 ("The product turns and catches the light. A short square loop.", "El producto gira y atrapa la luz. Un loop cuadrado corto."),
 ("A short vertical scene that tells a tiny story around the product.", "Una escena vertical corta que cuenta una historia mínima alrededor del producto."),
 ("A presenter speaks your script to camera. Needs a presenter photo. Up to about 15 seconds.", "Un presentador dice tu guion a cámara. Necesita foto del presentador. Hasta unos 15 segundos."),
 ("Your script read by a voice, for audio ads or to lay over your own footage.", "Tu guion leído por una voz, para avisos de audio o para poner sobre tu propio material."),
]

files = []
for root, dirs, fs in os.walk('src'):
    dirs[:] = [d for d in dirs if d not in ('node_modules', '.next')]
    for fn in fs:
        if fn.endswith(('.ts', '.tsx')):
            files.append(os.path.join(root, fn))

miss = []
applied = 0
for path in files:
    s = open(path, encoding='utf-8').read()
    o = s
    for a, b in PAIRS:
        if a in s:
            s = s.replace(a, b)
    if s != o:
        open(path, 'w', encoding='utf-8').write(s)
        applied += 1
for a, b in PAIRS:
    pass
# verify which pairs never matched anywhere
allsrc = "\n".join(open(p, encoding='utf-8').read() for p in files)
for a, b in PAIRS:
    if a in allsrc:
        miss.append(a)
print('pares', len(PAIRS), 'archivos tocados', applied, 'sin match', len(miss))
for m in miss[:20]:
    print('MISS:', m[:90])
