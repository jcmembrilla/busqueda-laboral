// Panel de Mi CV: toda la lógica cliente de /mi-cv (pestañas, formulario, foto
// con encuadre, publicar/ocultar, eliminar, plantillas, PDF y compartir).
// Vive en un módulo aparte para que mi-cv.astro sólo tenga el markup y para
// poder testear y dividir esta lógica sin tocar el HTML.
import { obtenerSesionActiva, cerrarSesion, reenviarConfirmacion } from '../../services/auth.service'
import {
  guardarCurriculum,
  cambiarEstadoCurriculum,
  eliminarCurriculum,
  obtenerCurriculumPropio,
  actualizarFormatoCurriculum,
  actualizarTonoCurriculum,
  guardarEncuadreFoto,
} from '../../services/curriculum.service'
import type { Curriculum } from '../../utils/constants'
import { renderCvHtml } from '../../utils/cv-render'
import {
  compressImageToBlob,
  procesarImagen,
  fotoConVersion,
  eliminarObjetoStorage,
} from '../../utils/images'
import { mostrarExito, mostrarError as mostrarErrorUI } from '../../utils/ui'
import {
  ENCUADRE_CENTRADO,
  estiloEncuadre,
  iniciarArrastreEncuadre,
  normalizarEncuadre,
  tieneEncuadreMovible,
} from '../../utils/encuadre-imagen'
import { initPdfDownloadHandler } from '../../utils/pdf-handler'
import { compartirLink } from '../../utils/compartir'
import {
  DEMO_USER_ID,
  actualizarCurriculumDemo,
  blobADataUrl,
  crearCurriculumDemo,
  esModoDemo,
} from './demo'

export async function iniciarPanelMiCv() {
  const modoDemo = esModoDemo()
  const sesion = modoDemo
    ? { id: DEMO_USER_ID, email: 'demo@busqueda-laboral.local', emailConfirmado: true }
    : await obtenerSesionActiva()
  if (!sesion) {
    window.location.href = '/login?registro=cv'
    return
  }

  document.getElementById('loading-screen')?.classList.add('hidden')
  document.getElementById('contenido-cv')?.classList.remove('hidden')
  if (modoDemo) document.getElementById('modo-demo-aviso')?.classList.remove('hidden')

  // Cerrar sesión: vuelve a la cartelera. Si Supabase ya no tiene sesión,
  // cerrarSesion falla pero el destino es el mismo.
  document.getElementById('btn-cerrar-sesion')?.addEventListener('click', async () => {
    const boton = document.getElementById('btn-cerrar-sesion') as HTMLButtonElement | null
    if (boton) boton.disabled = true
    if (!modoDemo) {
      try {
        await cerrarSesion()
      } catch {
        // Sin sesión activa: igual redirigimos.
      }
    }
    window.location.assign('/')
  })

  if (!modoDemo && !sesion.emailConfirmado) {
    const aviso = document.getElementById('modo-demo-aviso')
    if (aviso) {
      aviso.classList.remove('hidden')
      aviso.style.background = 'var(--alert-error-bg)'
      aviso.style.borderColor = 'var(--alert-error-border)'
      aviso.style.color = 'var(--alert-error-text)'
      aviso.innerHTML = ''
      const p = document.createElement('p')
      p.textContent = 'Tenés que confirmar tu correo para publicar y administrar tu CV.'
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'mt-3 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer'
      btn.style.background = 'var(--accent)'
      btn.style.color = 'var(--accent-contrast)'
      btn.textContent = 'Reenviar correo de confirmación'
      btn.addEventListener('click', async () => {
        btn.disabled = true
        btn.textContent = 'Enviando...'
        const res = await reenviarConfirmacion(sesion.email, '/mi-cv')
        btn.textContent = res.success ? 'Correo enviado' : 'No se pudo enviar'
        p.textContent = res.mensaje
      })
      aviso.append(p, btn)
    }
    // Bloquear edición/publicación: ocultar acciones principales.
    document.getElementById('pestana-micv')?.classList.add('hidden')
    document.getElementById('pestana-ejemplo')?.classList.remove('hidden')
    document.getElementById('tab-micv')?.classList.add('hidden')
    document.getElementById('tab-ejemplo')?.classList.add('hidden')
    return
  }

  const tabMiCv = document.getElementById('tab-micv') as HTMLButtonElement
  const tabEjemplo = document.getElementById('tab-ejemplo') as HTMLButtonElement
  const pestanaMiCv = document.getElementById('pestana-micv') as HTMLDivElement
  const pestanaEjemplo = document.getElementById('pestana-ejemplo') as HTMLDivElement

  function activarPestana(micv: boolean) {
    pestanaMiCv?.classList.toggle('hidden', !micv)
    pestanaEjemplo?.classList.toggle('hidden', micv)
    if (tabMiCv) {
      tabMiCv.style.background = micv ? 'var(--accent)' : 'var(--elevated)'
      tabMiCv.style.color = micv ? 'var(--accent-contrast)' : 'var(--tertiary)'
    }
    if (tabEjemplo) {
      tabEjemplo.style.background = micv ? 'var(--elevated)' : 'var(--accent)'
      tabEjemplo.style.color = micv ? 'var(--tertiary)' : 'var(--accent-contrast)'
    }
  }

  tabMiCv?.addEventListener('click', () => activarPestana(true))
  tabEjemplo?.addEventListener('click', () => activarPestana(false))

  const alertaSuccess = document.getElementById('alerta-success') as HTMLDivElement
  const alertaSuccessT = document.getElementById('alerta-success-texto') as HTMLSpanElement
  const alertaError = document.getElementById('alerta-error') as HTMLDivElement
  const alertaErrorT = document.getElementById('alerta-error-texto') as HTMLSpanElement

  const cvSinDatos = document.getElementById('cv-sin-datos') as HTMLDivElement
  const cvPreview = document.getElementById('cv-preview') as HTMLDivElement
  const cvPreviewCard = document.getElementById('cv-preview-card') as HTMLDivElement
  const btnCrearCv = document.getElementById('btn-crear-cv') as HTMLButtonElement
  const btnToggleCv = document.getElementById('btn-toggle-cv') as HTMLButtonElement
  const btnEditarCv = document.getElementById('btn-editar-cv') as HTMLButtonElement
  const btnEliminarCv = document.getElementById('btn-eliminar-cv') as HTMLButtonElement
  const formCv = document.getElementById('form-cv') as HTMLFormElement
  const formCvTitulo = document.getElementById('form-cv-titulo') as HTMLParagraphElement
  const cvCompletitudTexto = document.getElementById(
    'cv-completitud-texto',
  ) as HTMLParagraphElement | null
  const cvCompletitudBarra = document.getElementById(
    'cv-completitud-barra',
  ) as HTMLDivElement | null
  const cvNombreError = document.getElementById('cv-nombre-error')
  const cvCiudadError = document.getElementById('cv-ciudad-error')
  const cvWhatsappError = document.getElementById('cv-whatsapp-error')

  function setCvFieldError(input: HTMLElement | null, el: HTMLElement | null, msg: string | null) {
    if (el) {
      el.textContent = msg ?? ''
      el.classList.toggle('hidden', !msg)
    }
    if (
      input instanceof HTMLInputElement ||
      input instanceof HTMLTextAreaElement ||
      input instanceof HTMLSelectElement
    ) {
      input.toggleAttribute('aria-invalid', !!msg)
    }
  }

  const inputCvNombre = document.getElementById('cv-nombre') as HTMLInputElement
  const cvRubrosLista = document.getElementById('cv-rubros-lista') as HTMLDivElement | null
  const cvRubrosResumen = document.getElementById('cv-rubros-resumen') as HTMLSpanElement | null
  const cvRubrosInputs = () =>
    Array.from(document.querySelectorAll<HTMLInputElement>('input[name="cv-rubro"]'))
  function obtenerRubrosSeleccionados(): string[] {
    return cvRubrosInputs()
      .filter((i) => i.checked)
      .map((i) => i.value)
  }
  function setRubrosSeleccionados(rubros: string[]) {
    const set = new Set(rubros)
    for (const input of cvRubrosInputs()) input.checked = set.has(input.value)
    pintarResumenRubros()
  }
  function pintarResumenRubros() {
    const sel = obtenerRubrosSeleccionados()
    if (!cvRubrosResumen) return
    if (sel.length === 0) {
      cvRubrosResumen.textContent = 'Elegí uno o más rubros'
      cvRubrosResumen.style.color = 'var(--tertiary)'
      return
    }
    const labels = sel.map(
      (v) =>
        cvRubrosInputs()
          .find((i) => i.value === v)
          ?.closest('label')
          ?.textContent?.trim() || v,
    )
    cvRubrosResumen.textContent =
      labels.length <= 2 ? labels.join(', ') : `${labels.length} rubros seleccionados`
    cvRubrosResumen.style.color = 'var(--primary)'
  }
  cvRubrosLista?.addEventListener('change', () => {
    pintarResumenRubros()
    actualizarCompletitudCv()
  })
  const inputCvSobreMi = document.getElementById('cv-sobre-mi') as HTMLTextAreaElement
  const cvSobreMiContador = document.getElementById('cv-sobre-mi-contador') as HTMLParagraphElement
  const inputCvHabilidades = document.getElementById('cv-habilidades') as HTMLTextAreaElement
  const inputCvExperiencia = document.getElementById('cv-experiencia') as HTMLTextAreaElement
  const inputCvDisponibilidad = document.getElementById('cv-disponibilidad') as HTMLInputElement
  const inputCvWhatsapp = document.getElementById('cv-whatsapp') as HTMLInputElement
  inputCvNombre.addEventListener('input', () => {
    if (inputCvNombre.value.trim()) setCvFieldError(inputCvNombre, cvNombreError, null)
  })
  inputCvWhatsapp.addEventListener('input', () => {
    if (inputCvWhatsapp.value.trim()) setCvFieldError(inputCvWhatsapp, cvWhatsappError, null)
  })
  document.getElementById('cv-ciudad-input')?.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement
    if (input.value.trim()) setCvFieldError(input, cvCiudadError, null)
  })
  const inputCvEmail = document.getElementById('cv-email') as HTMLInputElement
  const inputCvDireccion = document.getElementById('cv-direccion') as HTMLInputElement
  const inputCvNivelEstudios = document.getElementById('cv-nivel-estudios') as HTMLSelectElement
  const inputCvMovilidad = document.getElementById('cv-movilidad') as HTMLSelectElement
  const inputCvIdiomas = document.getElementById('cv-idiomas') as HTMLInputElement
  let formatoSeleccionado: Curriculum['formato'] = 'clasico'
  const controlesFormato = Array.from(
    document.querySelectorAll('[data-formato-control]'),
  ) as HTMLElement[]
  let tonoSeleccionado: NonNullable<Curriculum['tono']> = 'azul'
  const controlesTono = Array.from(
    document.querySelectorAll('[data-tono-control]'),
  ) as HTMLElement[]
  const btnCvFoto = document.getElementById('btn-cv-foto') as HTMLButtonElement
  const inputCvFoto = document.getElementById('cv-foto') as HTMLInputElement
  const cvFotoPreview = document.getElementById('cv-foto-preview') as HTMLDivElement
  const cvFotoImg = document.getElementById('cv-foto-img') as HTMLImageElement
  const cvFotoAyuda = document.getElementById('cv-foto-encuadre-ayuda') as HTMLParagraphElement
  const cvFotoAviso = document.getElementById('cv-foto-encuadre-aviso') as HTMLParagraphElement
  const btnCvFotoCentrar = document.getElementById('btn-cv-foto-centrar') as HTMLButtonElement
  const btnCvFotoQuitar = document.getElementById('btn-cv-foto-quitar') as HTMLButtonElement
  const btnCancelarCv = document.getElementById('btn-cancelar-cv') as HTMLButtonElement

  let curriculum: Curriculum | null = null
  let cvFotoBlob: Blob | null = null
  let cvFotoObjectUrl: string | null = null
  const SOBRE_MI_MAX = 300

  function pintarContadorSobreMi() {
    cvSobreMiContador.textContent = `${inputCvSobreMi.value.length}/${SOBRE_MI_MAX}`
    const lleno = inputCvSobreMi.value.length >= SOBRE_MI_MAX
    cvSobreMiContador.style.color = lleno ? 'var(--accent-text)' : 'var(--tertiary)'
  }

  function actualizarCompletitudCv() {
    if (!cvCompletitudTexto || !cvCompletitudBarra) return
    const ciudadVisible = document.getElementById('cv-ciudad-input') as HTMLInputElement | null
    const checks = [
      inputCvNombre.value.trim().length > 0,
      !!ciudadVisible?.value.trim() && ciudadVisible?.dataset.validada === '1',
      inputCvWhatsapp.value.trim().length > 0,
      inputCvSobreMi.value.trim().length > 0,
      inputCvHabilidades.value.trim().length > 0,
      inputCvExperiencia.value.trim().length > 0,
      inputCvDisponibilidad.value.trim().length > 0,
      !!cvFotoBlob || (!!curriculum?.foto && !cvFotoRemovida),
      inputCvEmail.value.trim().length > 0,
    ]
    const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100)
    cvCompletitudTexto.textContent = `${pct}% completo`
    cvCompletitudBarra.style.width = `${pct}%`
  }

  inputCvSobreMi.addEventListener('input', pintarContadorSobreMi)
  pintarContadorSobreMi()
  formCv?.addEventListener('input', actualizarCompletitudCv)
  formCv?.addEventListener('change', actualizarCompletitudCv)
  let cvFotoRemovida = false
  let cvFotoEncuadreActual = { ...ENCUADRE_CENTRADO }
  let detenerDragFoto: (() => void) | null = null

  // El encuadre vive en el <img> con object-position: es exactamente lo mismo
  // que aplica cv-render.ts al mostrar el CV, así que el preview es WYSIWYG.
  function pintarEncuadreFoto() {
    cvFotoImg.style.objectPosition = estiloEncuadre(cvFotoEncuadreActual)
  }

  function anunciarEncuadreFoto() {
    cvFotoAviso.textContent = `Encuadre en ${cvFotoEncuadreActual.x} por ciento horizontal y ${cvFotoEncuadreActual.y} por ciento vertical.`
  }

  // Persiste el encuadre al soltar el arrastre, no al guardar el formulario. Si
  // solo se guardara en el submit, "Cancelar" lo descartaba en silencio y había
  // que repetir el ajuste.
  //
  // Solo si la foto es la que ya está guardada: si el postulante acaba de elegir
  // una foto nueva o la quitó, el encuadre pertenece a otra imagen y recién vale
  // cuando se envíe el formulario.
  async function persistirEncuadreFoto(encuadre: { x: number; y: number }) {
    if (cvFotoBlob || cvFotoRemovida || !curriculum) return
    if (modoDemo) {
      curriculum = { ...curriculum, fotoPosX: encuadre.x, fotoPosY: encuadre.y }
      renderizarPreviewCv()
      return
    }
    const res = await guardarEncuadreFoto(encuadre.x, encuadre.y)
    if (!res.success) {
      mostrarErrorUI(
        alertaError,
        alertaErrorT,
        'No se pudo guardar el encuadre. Guardá el CV para reintentarlo.',
        alertaSuccess,
      )
      return
    }
    // Reflejarlo en el objeto en memoria para que Cancelar no lo revierta.
    curriculum = { ...curriculum, fotoPosX: encuadre.x, fotoPosY: encuadre.y }
    renderizarPreviewCv()
  }

  // Las fotos viejas del CV quedaron recortadas al centro, así que no hay nada
  // que reencuadrar: en ese caso se oculta la ayuda y no se activa el arrastre.
  function pintarAyudaEncuadre() {
    const movible = tieneEncuadreMovible(cvFotoImg)
    cvFotoAyuda.textContent = movible
      ? 'Arrastrá la foto para elegir cómo queda el encuadre.'
      : 'Tu foto ya está cuadrada, no necesita encuadre.'
    cvFotoImg.tabIndex = movible ? 0 : -1
    btnCvFotoCentrar.classList.toggle('hidden', !movible)
    return movible
  }

  function activarDragFoto() {
    detenerDragFoto?.()
    detenerDragFoto = null
    if (!pintarAyudaEncuadre()) return

    detenerDragFoto = iniciarArrastreEncuadre({
      objetivo: cvFotoImg,
      encuadreInicial: cvFotoEncuadreActual,
      onCambio: (encuadre) => {
        cvFotoEncuadreActual = encuadre
        pintarEncuadreFoto()
      },
      onFin: (encuadre) => {
        anunciarEncuadreFoto()
        persistirEncuadreFoto(encuadre)
      },
    })
  }

  // El arrastre mide el desborde real de la imagen, así que solo puede
  // activarse cuando el <img> ya cargó y tiene dimensiones naturales.
  function activarDragFotoAlCargar() {
    if (cvFotoImg.complete && cvFotoImg.naturalWidth > 0) {
      activarDragFoto()
    } else {
      cvFotoImg.addEventListener(
        'load',
        () => {
          pintarEncuadreFoto()
          activarDragFoto()
        },
        { once: true },
      )
    }
  }

  function renderizarPreviewCv() {
    if (!curriculum || !cvPreviewCard) return
    cvPreviewCard.innerHTML = renderCvHtml(curriculum, curriculum.formato || 'clasico')

    if (btnToggleCv) {
      const textoToggle = document.getElementById('texto-toggle-cv')
      if (textoToggle) {
        textoToggle.textContent = curriculum.activo
          ? 'Quitar de la cartelera'
          : 'Publicar en la cartelera'
      }
      btnToggleCv.style.background = curriculum.activo ? '#ef4444' : 'var(--accent)'
      btnToggleCv.style.color = '#ffffff'
    }

    const avisoOculto = document.getElementById('cv-oculto-aviso')
    if (avisoOculto) {
      avisoOculto.classList.toggle('hidden', curriculum.activo)
    }
  }

  function mostrarEstadoCv() {
    if (!cvSinDatos || !cvPreview) return
    const hayCv = !!curriculum
    cvSinDatos.classList.toggle('hidden', hayCv)
    cvPreview.classList.toggle('hidden', !hayCv)
    if (hayCv) renderizarPreviewCv()
  }

  function abrirFormCv(editar: boolean) {
    if (!formCv) return
    const hiddenCiudad = document.getElementById('cv-ciudad') as HTMLInputElement | null

    if (editar && curriculum) {
      formCvTitulo.textContent = 'Editar mi CV:'
      inputCvNombre.value = curriculum.nombre
      const ciudadVisible = document.getElementById('cv-ciudad-input') as HTMLInputElement
      if (ciudadVisible) {
        ciudadVisible.value = curriculum.ciudad
        if (curriculum.ciudad) ciudadVisible.dataset.validada = '1'
      }
      if (hiddenCiudad) hiddenCiudad.value = curriculum.ciudad
      setRubrosSeleccionados(curriculum.rubros || [])
      inputCvSobreMi.value = curriculum.sobreMi || ''
      pintarContadorSobreMi()
      inputCvHabilidades.value = curriculum.habilidades || ''
      inputCvExperiencia.value = curriculum.experiencia || ''
      inputCvDisponibilidad.value = curriculum.disponibilidad || ''
      inputCvWhatsapp.value = curriculum.whatsapp || ''
      inputCvEmail.value = curriculum.email || ''
      inputCvDireccion.value = curriculum.direccion || ''
      inputCvNivelEstudios.value = curriculum.nivelEstudios || ''
      inputCvMovilidad.value = curriculum.movilidad || ''
      inputCvIdiomas.value = curriculum.idiomas || ''
      formatoSeleccionado = curriculum.formato || 'clasico'
      tonoSeleccionado = curriculum.tono || 'azul'
      pintarControlesFormato()
      pintarControlesTono()
      cvFotoBlob = null
      cvFotoRemovida = false
      detenerDragFoto?.()
      detenerDragFoto = null
      cvFotoEncuadreActual = normalizarEncuadre(curriculum.fotoPosX, curriculum.fotoPosY)
      if (
        curriculum.foto &&
        (curriculum.foto.startsWith('https://') || curriculum.foto.startsWith('data:image/'))
      ) {
        cvFotoImg.src = fotoConVersion(curriculum.foto, curriculum.updatedAt)
        pintarEncuadreFoto()
        cvFotoPreview.classList.remove('hidden')
        activarDragFotoAlCargar()
      } else {
        cvFotoPreview.classList.add('hidden')
      }
    } else {
      formCvTitulo.textContent = 'Nuevo CV:'
      formCv.reset()
      setRubrosSeleccionados([])
      pintarContadorSobreMi()
      formatoSeleccionado = 'clasico'
      tonoSeleccionado = 'azul'
      pintarControlesFormato()
      pintarControlesTono()
      cvFotoBlob = null
      cvFotoRemovida = false
      cvFotoEncuadreActual = { ...ENCUADRE_CENTRADO }
      detenerDragFoto?.()
      detenerDragFoto = null
      cvFotoPreview.classList.add('hidden')
      if (hiddenCiudad) hiddenCiudad.value = ''
    }

    formCv.classList.remove('hidden')
    if (btnCrearCv) btnCrearCv.classList.add('hidden')
    if (cvPreview) cvPreview.classList.add('hidden')
    if (cvSinDatos) cvSinDatos.classList.add('hidden')
    actualizarCompletitudCv()
    inputCvNombre.focus()
  }

  function cerrarFormCv() {
    formCv?.classList.add('hidden')
    if (curriculum) {
      cvPreview?.classList.remove('hidden')
    } else {
      cvSinDatos?.classList.remove('hidden')
    }
  }

  async function cargarMiCv() {
    curriculum = modoDemo ? crearCurriculumDemo() : await obtenerCurriculumPropio()
    mostrarEstadoCv()
  }

  btnCrearCv?.addEventListener('click', () => abrirFormCv(false))
  btnEditarCv?.addEventListener('click', () => abrirFormCv(true))
  btnCancelarCv?.addEventListener('click', cerrarFormCv)

  btnCvFoto?.addEventListener('click', () => inputCvFoto?.click())
  inputCvFoto?.addEventListener('change', async () => {
    const file = inputCvFoto.files?.[0]
    if (!file) return
    try {
      // Perfil 'cv-foto': sin recorte, para que el encuadre se elija después y
      // no quede horneado en el archivo (T-33).
      cvFotoBlob = await compressImageToBlob(file, 'cv-foto')
      cvFotoEncuadreActual = { ...ENCUADRE_CENTRADO }
      pintarEncuadreFoto()
      // Se revoca la anterior: sin esto cada re-selección filtra el blob
      // anterior en memoria hasta que se descarga la página.
      if (cvFotoObjectUrl) URL.revokeObjectURL(cvFotoObjectUrl)
      cvFotoObjectUrl = URL.createObjectURL(cvFotoBlob as Blob)
      cvFotoImg.src = cvFotoObjectUrl
      cvFotoPreview.classList.remove('hidden')
      cvFotoRemovida = false
      activarDragFotoAlCargar()
      actualizarCompletitudCv()
    } catch (e: unknown) {
      mostrarErrorUI(
        alertaError,
        alertaErrorT,
        e instanceof Error ? e.message : 'Error al procesar la imagen.',
        alertaSuccess,
      )
      inputCvFoto.value = ''
      cvFotoBlob = null
    }
  })
  btnCvFotoQuitar?.addEventListener('click', () => {
    cvFotoBlob = null
    cvFotoRemovida = true
    cvFotoEncuadreActual = { ...ENCUADRE_CENTRADO }
    detenerDragFoto?.()
    detenerDragFoto = null
    cvFotoPreview.classList.add('hidden')
    inputCvFoto.value = ''
    actualizarCompletitudCv()
  })

  btnCvFotoCentrar?.addEventListener('click', () => {
    cvFotoEncuadreActual = { ...ENCUADRE_CENTRADO }
    pintarEncuadreFoto()
    anunciarEncuadreFoto()
  })

  btnToggleCv?.addEventListener('click', async () => {
    if (!curriculum) return
    if (modoDemo) {
      curriculum = { ...curriculum, activo: !curriculum.activo }
      mostrarEstadoCv()
      mostrarExito(
        alertaSuccess,
        alertaSuccessT,
        curriculum.activo
          ? 'Tu CV está publicado en la cartelera. (demo)'
          : 'Tu CV ya no aparece en la cartelera. (demo)',
        alertaError,
      )
      return
    }
    const res = await cambiarEstadoCurriculum(!curriculum.activo)
    if (res.success && res.curriculum) {
      curriculum = res.curriculum
      mostrarEstadoCv()
      mostrarExito(alertaSuccess, alertaSuccessT, res.message, alertaError)
    } else {
      mostrarErrorUI(alertaError, alertaErrorT, res.message, alertaSuccess)
    }
  })

  initPdfDownloadHandler({
    btnId: 'btn-descargar-cv',
    spinnerId: 'spinner-pdf',
    textoId: 'texto-pdf',
    getData: () => curriculum,
    onError: () =>
      mostrarErrorUI(
        alertaError,
        alertaErrorT,
        'No se pudo generar el PDF. Probá de nuevo.',
        alertaSuccess,
      ),
  })

  document.getElementById('btn-compartir-cv')?.addEventListener('click', () => {
    if (!curriculum) return
    const toast = document.getElementById('toast-mi-cv')
    const url = `${window.location.origin}/cv/${curriculum.id}`
    void compartirLink(url, `CV de ${curriculum.nombre}`, toast)
  })

  btnEliminarCv?.addEventListener('click', async () => {
    if (!curriculum) return
    if (!window.confirm('¿Eliminás tu CV de la cartelera? Esta acción no se puede deshacer.')) {
      return
    }
    if (modoDemo) {
      curriculum = null
      mostrarEstadoCv()
      mostrarExito(alertaSuccess, alertaSuccessT, 'Tu CV fue eliminado. (demo)', alertaError)
      return
    }
    const res = await eliminarCurriculum()
    if (res.success) {
      curriculum = null
      mostrarEstadoCv()
      mostrarExito(alertaSuccess, alertaSuccessT, res.message, alertaError)
    } else {
      mostrarErrorUI(alertaError, alertaErrorT, res.message, alertaSuccess)
    }
  })

  function pintarControlesFormato() {
    for (const control of controlesFormato) {
      const botones = Array.from(
        control.querySelectorAll('button[data-formato]'),
      ) as HTMLButtonElement[]
      for (const boton of botones) {
        const activo = boton.dataset.formato === formatoSeleccionado
        boton.style.background = activo ? 'var(--accent)' : 'var(--elevated)'
        boton.style.color = activo ? 'var(--accent-contrast)' : 'var(--tertiary)'
        boton.style.border = `1px solid ${activo ? 'transparent' : 'var(--border-strong)'}`
        boton.style.boxShadow = activo ? '0 2px 6px rgba(0,0,0,0.08)' : 'none'
      }
    }
  }

  for (const control of controlesFormato) {
    control.addEventListener('click', async (e) => {
      const boton = (e.target as HTMLElement).closest(
        'button[data-formato]',
      ) as HTMLButtonElement | null
      if (!boton) return
      const formato = boton.dataset.formato as Curriculum['formato']
      if (!formato || formato === formatoSeleccionado) return
      formatoSeleccionado = formato
      pintarControlesFormato()
      if (curriculum && cvPreviewCard) {
        curriculum.formato = formato
        const generando = document.createElement('div')
        generando.className = 'flex flex-col items-center justify-center gap-2 py-10 text-sm'
        generando.style.color = 'var(--tertiary)'
        generando.innerHTML = `<span class="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style="border-color: var(--quaternary)"></span><span>Generando…</span>`
        cvPreviewCard.innerHTML = ''
        cvPreviewCard.appendChild(generando)
        await new Promise((r) => setTimeout(r, 700))
        renderizarPreviewCv()
        if (!modoDemo) {
          const res = await actualizarFormatoCurriculum(formato)
          if (res.success && res.curriculum) {
            curriculum = res.curriculum
          }
        }
      } else {
        renderizarPreviewCv()
      }
    })
  }
  pintarControlesFormato()

  function pintarControlesTono() {
    for (const control of controlesTono) {
      const botones = Array.from(
        control.querySelectorAll('button[data-tono]'),
      ) as HTMLButtonElement[]
      for (const boton of botones) {
        const activo = boton.dataset.tono === tonoSeleccionado
        boton.style.background = activo ? 'var(--accent-soft)' : 'var(--elevated)'
        boton.style.color = activo ? 'var(--primary)' : 'var(--tertiary)'
        boton.style.border = `1px solid ${activo ? 'var(--accent)' : 'var(--border-strong)'}`
        boton.style.boxShadow = activo ? '0 0 0 2px var(--accent-soft)' : 'none'
        boton.setAttribute('aria-pressed', String(activo))
      }
    }
  }

  for (const control of controlesTono) {
    control.addEventListener('click', async (e) => {
      const boton = (e.target as HTMLElement).closest(
        'button[data-tono]',
      ) as HTMLButtonElement | null
      if (!boton) return
      const tono = boton.dataset.tono as NonNullable<Curriculum['tono']>
      if (!tono || tono === tonoSeleccionado) return
      tonoSeleccionado = tono
      pintarControlesTono()
      if (curriculum && cvPreviewCard) {
        curriculum.tono = tono
        renderizarPreviewCv()
        if (!modoDemo) {
          const res = await actualizarTonoCurriculum(tono)
          if (res.success && res.curriculum) {
            curriculum = res.curriculum
          }
        }
      } else {
        // Sin CV guardado aún: solo actualiza la selección local (se guarda al crear).
        if (curriculum) curriculum.tono = tono
      }
    })
  }
  pintarControlesTono()

  formCv?.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (!sesion) return

    const ciudadVisible = document.getElementById('cv-ciudad-input') as HTMLInputElement
    const ciudad = ciudadVisible?.value?.trim() || ''
    setCvFieldError(inputCvNombre, cvNombreError, null)
    setCvFieldError(ciudadVisible, cvCiudadError, null)
    setCvFieldError(inputCvWhatsapp, cvWhatsappError, null)

    let firstInvalid: HTMLElement | null = null
    if (!inputCvNombre.value.trim()) {
      setCvFieldError(inputCvNombre, cvNombreError, 'Escribí tu nombre completo.')
      firstInvalid ??= inputCvNombre
    }
    if (!ciudad) {
      setCvFieldError(ciudadVisible, cvCiudadError, 'Escribí tu ciudad o localidad.')
      firstInvalid ??= ciudadVisible
    } else if (ciudad.length < 2) {
      setCvFieldError(ciudadVisible, cvCiudadError, 'Escribí una ciudad o localidad válida.')
      firstInvalid ??= ciudadVisible
    }
    if (!inputCvWhatsapp.value.trim()) {
      setCvFieldError(inputCvWhatsapp, cvWhatsappError, 'Escribí tu WhatsApp de contacto.')
      firstInvalid ??= inputCvWhatsapp
    }
    if (firstInvalid) {
      firstInvalid.focus()
      return
    }

    const datos = {
      nombre: inputCvNombre.value.trim(),
      ciudad,
      rubros: obtenerRubrosSeleccionados(),
      sobreMi: inputCvSobreMi.value.trim(),
      habilidades: inputCvHabilidades.value.trim(),
      experiencia: inputCvExperiencia.value.trim(),
      disponibilidad: inputCvDisponibilidad.value.trim(),
      whatsapp: inputCvWhatsapp.value.trim(),
      email: inputCvEmail.value.trim(),
      direccion: inputCvDireccion.value.trim(),
      nivelEstudios: inputCvNivelEstudios.value || undefined,
      movilidad: inputCvMovilidad.value || undefined,
      idiomas: inputCvIdiomas.value.trim(),
      formato: formatoSeleccionado,
      tono: tonoSeleccionado,
      fotoPosX: cvFotoEncuadreActual.x,
      fotoPosY: cvFotoEncuadreActual.y,
    }

    let foto: string | undefined
    const fotoAnterior = curriculum?.foto
    if (cvFotoBlob) {
      try {
        foto = modoDemo
          ? await blobADataUrl(cvFotoBlob)
          : await procesarImagen(cvFotoBlob, sesion.id, 'cv-foto')
      } catch (err: unknown) {
        mostrarErrorUI(
          alertaError,
          alertaErrorT,
          err instanceof Error ? err.message : 'Error al subir la foto.',
          alertaSuccess,
        )
        return
      }
    } else if (!cvFotoRemovida && curriculum?.foto) {
      foto = curriculum.foto
    }

    if (modoDemo) {
      curriculum = actualizarCurriculumDemo(curriculum, datos, foto)
      cerrarFormCv()
      mostrarEstadoCv()
      const mensajeDemo = curriculum.activo
        ? 'Tu CV se guardó correctamente. (demo)'
        : 'Tu CV se guardó correctamente. Quedó sin publicar. (demo)'
      mostrarExito(alertaSuccess, alertaSuccessT, mensajeDemo, alertaError)
      return
    }

    const res = await guardarCurriculum(datos, foto)
    if (res.success && res.curriculum) {
      if (cvFotoRemovida && fotoAnterior) {
        await eliminarObjetoStorage(fotoAnterior)
      }
      curriculum = res.curriculum
      cerrarFormCv()
      mostrarEstadoCv()
      const mensajeGuardado = res.curriculum.activo
        ? res.message
        : `${res.message} Quedó sin publicar: publicalo cuando quieras aparecer en la cartelera.`
      mostrarExito(alertaSuccess, alertaSuccessT, mensajeGuardado, alertaError)
    } else {
      mostrarErrorUI(alertaError, alertaErrorT, res.message, alertaSuccess)
    }
  })

  void cargarMiCv()
}
