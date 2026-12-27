import {normalizeCover} from './share.mjs?v=5'

const editorThemeLabels = {
  lavender:'Лаванда', cherry:'Вишня', champagne:'Шампань',
  midnight:'Опівніч', matcha:'Матча', frost:'Іній'
}

// Keep only the small square portrait. Neither the file nor its metadata is shared.
async function portraitFromFile(file) {
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    await image.decode()
    const w = image.naturalWidth, h = image.naturalHeight, size = Math.min(w,h)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0,0,64,64)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image,(w-size)/2,(h-size)/2,size,size,0,0,64,64)
    // Try to stay below typical messaging limits, including on detailed photographs.
    let avatar
    for (const quality of [.72,.58,.46,.36,.28]) {
      avatar = canvas.toDataURL('image/jpeg',quality)
      if (avatar.length <= 1550) break
    }
    if (!normalizeCover({avatar}).avatar) throw new Error('Unsupported portrait')
    return avatar
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function openCoverEditor({list,openPanel,close,onSave,esc,icon}) {
  const initial = normalizeCover(list.cover)
  let avatar = initial.avatar || ''
  const themes = Object.entries(editorThemeLabels).map(([key,label])=>
    `<label class="cover-option" data-theme="${key}">
       <input type="radio" name="theme" value="${key}" ${(initial.theme || 'lavender')===key?'checked':''}>
       <span><i>${icon('check',15)}</i>${label}</span>
     </label>`).join('')
  openPanel('Оформлення вішліста',`
    <form id="cover-form" autocomplete="off">
      <div class="cover-design">
        <div class="cover-proof" aria-hidden="true">
          <div><img alt="" hidden><small></small><strong></strong><span></span></div>
        </div>
        <fieldset>
          <legend>Тема обкладинки</legend>
          <div class="cover-options">${themes}</div>
        </fieldset>
        <div class="cover-photo">
          <input type="file" id="cover-file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" hidden>
          <button type="button" id="cover-upload">
            <span>${icon('person',21)}<img alt="" hidden></span><b></b>
          </button>
          <button type="button" id="cover-remove" aria-label="Прибрати фото" title="Прибрати фото">${icon('remove',18)}</button>
        </div>
        <p id="cover-feedback" role="status"></p>
      </div>
      <div class="cover-details">
        <label class="field">Назва вішліста
          <input id="cover-name" maxlength="44" required placeholder="Мій вішліст" value="${esc(list.name)}">
        </label>
        <div class="cover-event">
          <label class="field">Подія
            <input id="cover-occasion" maxlength="45" placeholder="День народження" value="${esc(initial.occasion)}">
          </label>
          <label class="field">Дата
            <input type="date" id="cover-date" min="0001-01-01" max="9999-12-31" value="${esc(initial.date)}">
          </label>
        </div>
        <label class="field"><span>Повідомлення для друзів <small id="cover-count" aria-hidden="true"></small></span>
          <textarea id="cover-message" maxlength="160" rows="3" placeholder="Дякую, що святкуєш зі мною!">${esc(initial.message)}</textarea>
        </label>
        <p class="cover-privacy">${icon('eye',17)}<span>Обкладинку з фото й повідомленням бачитимуть усі, хто отримає посилання.</span></p>
      </div>
      <div class="actions">
        <button type="button" id="cover-reset">${icon('refresh',17)}Скинути</button>
        <button type="button" class="secondary" data-act="close">Скасувати</button>
        <button type="submit" class="primary">Зберегти</button>
      </div>
    </form>`)
  const form = document.getElementById('cover-form')
  const el = id=>form.querySelector('#cover-'+id)
  const name = el('name'), occasion = el('occasion'), date = el('date'), message = el('message')
  const theme = form.elements.namedItem('theme')
  const file = el('file'), upload = el('upload'), remove = el('remove'), feedback = el('feedback')
  const save = form.querySelector('[type=submit]'), proof = form.querySelector('.cover-proof')
  const day = new Intl.DateTimeFormat('uk-UA',{day:'numeric',month:'long',timeZone:'UTC'})

  function preview() {
    form.dataset.theme = theme.value
    const when = date.valueAsDate ? day.format(date.valueAsDate) : ''
    proof.querySelector('small').textContent = [occasion.value.trim(),when].filter(Boolean).join(' · ')
    proof.querySelector('strong').textContent = name.value.trim() || 'Мій вішліст'
    proof.querySelector('span').textContent = message.value.trim()
    el('count').textContent = message.value.length+' / 160'
    name.setCustomValidity(name.value.trim() ? '' : 'Вкажи назву вішліста.')
  }
  function showPhoto() {
    for (const img of form.querySelectorAll('img')) {
      img.hidden = !avatar
      if (avatar) img.src = avatar
      else img.removeAttribute('src')
    }
    remove.hidden = !avatar
    upload.querySelector('b').textContent = avatar ? 'Змінити фото' : 'Додати фото профілю'
  }

  upload.onclick = ()=>file.click()
  file.onchange = async ()=>{
    const selected = file.files[0]
    if (!selected) return
    file.value = ''
    save.disabled = upload.disabled = remove.disabled = el('reset').disabled = true
    feedback.textContent = 'Готуємо фото…'
    try {
      avatar = await portraitFromFile(selected)
      showPhoto()
      feedback.textContent = ''
    } catch {
      feedback.textContent = 'Не вдалося прочитати фото. Спробуй JPG або PNG.'
    } finally {
      save.disabled = upload.disabled = remove.disabled = el('reset').disabled = false
    }
  }
  remove.onclick = ()=>{
    avatar = ''
    feedback.textContent = ''
    showPhoto()
    upload.focus()
  }
  el('reset').onclick = ()=>{
    avatar = occasion.value = date.value = message.value = feedback.textContent = ''
    theme.value = 'lavender'
    showPhoto()
    preview()
  }
  form.oninput = preview
  form.onsubmit = event=>{
    event.preventDefault()
    if (save.disabled) return
    const cover = normalizeCover({theme:theme.value,occasion:occasion.value.trim(),date:date.value,
      message:message.value.trim(),avatar})
    onSave({name:name.value.trim(),cover})
    close()
  }
  showPhoto()
  preview()
}
