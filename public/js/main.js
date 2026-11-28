(function () {
  'use strict'

  const DEFAULT_AVATAR = '/assets/default-avatar.svg'

  function initAvatarFallbacks () {
    const images = document.querySelectorAll('img[data-avatar-fallback]')
    images.forEach(function (img) {
      const applyFallback = function () {
        if (img.dataset.fallbackApplied === '1') return
        img.dataset.fallbackApplied = '1'
        img.src = DEFAULT_AVATAR
      }
      img.addEventListener('error', applyFallback)
      if (img.complete && img.naturalWidth === 0) {
        applyFallback()
      }
    })
  }

  function initDropdowns () {
    const dropdowns = document.querySelectorAll('[data-dropdown]')
    if (!dropdowns.length) return

    const closeAll = function (except) {
      dropdowns.forEach(function (dropdown) {
        if (dropdown === except) return
        const trigger = dropdown.querySelector('[data-dropdown-trigger]')
        const menu = dropdown.querySelector('[data-dropdown-menu]')
        dropdown.classList.remove('is-open')
        if (trigger) trigger.setAttribute('aria-expanded', 'false')
        if (menu) menu.hidden = true
      })
    }

    dropdowns.forEach(function (dropdown) {
      const trigger = dropdown.querySelector('[data-dropdown-trigger]')
      const menu = dropdown.querySelector('[data-dropdown-menu]')
      if (!trigger || !menu) return

      trigger.addEventListener('click', function (e) {
        e.stopPropagation()
        const isOpen = !menu.hidden
        closeAll(dropdown)
        menu.hidden = isOpen
        dropdown.classList.toggle('is-open', !isOpen)
        trigger.setAttribute('aria-expanded', isOpen ? 'false' : 'true')
      })
    })

    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-dropdown]')) {
        closeAll(null)
      }
    })

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAll(null)
      }
    })
  }

  function initAvatarPopovers () {
    const triggers = document.querySelectorAll('.blog-avatar-trigger[data-content]')
    if (!triggers.length) return

    let popover = null

    const ensurePopover = function () {
      if (popover) return popover
      popover = document.createElement('div')
      popover.className = 'blog-popover'
      popover.setAttribute('role', 'tooltip')
      popover.hidden = true

      const titleEl = document.createElement('p')
      titleEl.className = 'blog-popover-title'
      const contentEl = document.createElement('p')
      contentEl.className = 'blog-popover-content'

      popover.appendChild(titleEl)
      popover.appendChild(contentEl)
      document.body.appendChild(popover)
      return popover
    }

    const show = function (trigger) {
      const title = trigger.getAttribute('data-title') || ''
      const content = trigger.getAttribute('data-content') || ''
      if (!title && !content) return

      const el = ensurePopover()
      el.querySelector('.blog-popover-title').textContent = title
      el.querySelector('.blog-popover-content').textContent = content
      el.hidden = false

      const rect = trigger.getBoundingClientRect()
      const popRect = el.getBoundingClientRect()
      const margin = 12
      let left = rect.left
      if (left + popRect.width > window.innerWidth - margin) {
        left = window.innerWidth - popRect.width - margin
      }
      if (left < margin) {
        left = margin
      }

      let top = rect.bottom + 8
      if (top + popRect.height > window.innerHeight - margin) {
        top = Math.max(margin, rect.top - popRect.height - 8)
      }

      el.style.left = `${left}px`
      el.style.top = `${top}px`
    }

    const hide = function () {
      if (popover) {
        popover.hidden = true
      }
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('mouseenter', function () {
        show(trigger)
      })
      trigger.addEventListener('mouseleave', hide)
      trigger.addEventListener('focus', function () {
        show(trigger)
      })
      trigger.addEventListener('blur', hide)
    })

    window.addEventListener('scroll', hide, { passive: true })
  }

  function initAlerts () {
    const alerts = document.querySelectorAll('[data-alert]')
    if (!alerts.length) return

    const dismiss = function (alertEl) {
      if (!alertEl || alertEl.dataset.dismissed === '1') return
      alertEl.dataset.dismissed = '1'
      alertEl.classList.add('is-fading')
      window.setTimeout(function () {
        const container = alertEl.parentElement
        alertEl.remove()
        if (container && !container.querySelector('[data-alert]')) {
          container.remove()
        }
      }, 280)
    }

    alerts.forEach(function (alertEl) {
      const closeBtn = alertEl.querySelector('[data-alert-close]')
      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          dismiss(alertEl)
        })
      }

      const autoMs = parseInt(alertEl.getAttribute('data-auto-dismiss'), 10)
      if (autoMs > 0) {
        window.setTimeout(function () {
          dismiss(alertEl)
        }, autoMs)
      }
    })
  }

  function initConfirmModal () {
    const triggers = document.querySelectorAll('[data-confirm]')
    if (!triggers.length) return

    let backdrop = null
    let activeHref = null
    let lastFocused = null

    const ensureModal = function () {
      if (backdrop) return backdrop
      backdrop = document.createElement('div')
      backdrop.className = 'blog-modal-backdrop'
      backdrop.hidden = true

      const dialog = document.createElement('div')
      dialog.className = 'blog-modal'
      dialog.setAttribute('role', 'dialog')
      dialog.setAttribute('aria-modal', 'true')
      dialog.setAttribute('aria-labelledby', 'blog-modal-title')

      const title = document.createElement('h2')
      title.id = 'blog-modal-title'
      title.className = 'blog-modal-title'
      title.textContent = '确认删除'

      const desc = document.createElement('p')
      desc.className = 'blog-modal-desc'

      const target = document.createElement('p')
      target.className = 'blog-modal-target'
      target.hidden = true

      const actions = document.createElement('div')
      actions.className = 'blog-modal-actions'

      const cancelBtn = document.createElement('button')
      cancelBtn.type = 'button'
      cancelBtn.className = 'blog-btn blog-btn--secondary'
      cancelBtn.textContent = '取消'
      cancelBtn.setAttribute('data-modal-cancel', '')

      const confirmBtn = document.createElement('button')
      confirmBtn.type = 'button'
      confirmBtn.className = 'blog-btn blog-btn--danger'
      confirmBtn.textContent = '确认删除'
      confirmBtn.setAttribute('data-modal-confirm', '')

      actions.appendChild(cancelBtn)
      actions.appendChild(confirmBtn)
      dialog.appendChild(title)
      dialog.appendChild(desc)
      dialog.appendChild(target)
      dialog.appendChild(actions)
      backdrop.appendChild(dialog)
      document.body.appendChild(backdrop)

      cancelBtn.addEventListener('click', close)
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) close()
      })
      confirmBtn.addEventListener('click', function () {
        if (!activeHref) return
        confirmBtn.disabled = true
        confirmBtn.textContent = '删除中…'
        window.location.href = activeHref
      })

      return backdrop
    }

    const open = function (trigger) {
      const el = ensureModal()
      activeHref = trigger.getAttribute('href')
      lastFocused = trigger

      el.querySelector('.blog-modal-desc').textContent = trigger.getAttribute('data-confirm') || '确定要执行删除操作吗？'

      const targetTitle = trigger.getAttribute('data-confirm-title')
      const targetEl = el.querySelector('.blog-modal-target')
      if (targetTitle) {
        targetEl.textContent = `「${targetTitle}」`
        targetEl.hidden = false
      } else {
        targetEl.hidden = true
      }

      const confirmBtn = el.querySelector('[data-modal-confirm]')
      confirmBtn.disabled = false
      confirmBtn.textContent = '确认删除'

      el.hidden = false
      el.querySelector('[data-modal-cancel]').focus()
    }

    const close = function () {
      if (!backdrop || backdrop.hidden) return
      backdrop.hidden = true
      activeHref = null
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus()
      }
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault()
        open(trigger)
      })
    })

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && backdrop && !backdrop.hidden) {
        close()
      }
    })
  }

  function initExcerptFades () {
    const excerpts = document.querySelectorAll('[data-excerpt]')
    excerpts.forEach(function (el) {
      if (el.scrollHeight <= el.clientHeight + 4) {
        el.classList.add('is-short')
      }
    })
  }

  function initSignupEnhancements () {
    const avatarInput = document.querySelector('[data-avatar-input]')
    const avatarPreview = document.querySelector('[data-avatar-preview]')
    const avatarFilename = document.querySelector('[data-avatar-filename]')
    let objectUrl = null

    if (avatarInput && avatarPreview) {
      avatarInput.addEventListener('change', function () {
        const file = avatarInput.files && avatarInput.files[0]
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl)
          objectUrl = null
        }

        if (!file) {
          avatarPreview.src = DEFAULT_AVATAR
          if (avatarFilename) {
            avatarFilename.textContent = '支持 JPG / PNG / GIF / WebP，建议不超过 2MB'
          }
          return
        }

        if (file.type && file.type.indexOf('image/') === 0) {
          objectUrl = URL.createObjectURL(file)
          avatarPreview.src = objectUrl
        }

        if (avatarFilename) {
          const sizeKb = Math.round(file.size / 1024)
          const overLimit = file.size > 2 * 1024 * 1024
          avatarFilename.textContent = overLimit
            ? `已选择 ${file.name}（${sizeKb} KB，文件偏大，建议压缩至 2MB 以内）`
            : `已选择 ${file.name}（${sizeKb} KB）`
        }
      })
    }

    const bioInput = document.getElementById('signup-bio')
    const bioCounter = document.querySelector('[data-bio-counter]')
    if (bioInput && bioCounter) {
      const updateBioCount = function () {
        const len = bioInput.value.length
        bioCounter.textContent = `${len} / 30`
        bioCounter.classList.toggle('is-over', len > 30)
      }
      bioInput.addEventListener('input', updateBioCount)
      updateBioCount()
    }
  }

  function initMarkdownToolbar () {
    const toolbars = document.querySelectorAll('[data-md-toolbar]')
    toolbars.forEach(function (toolbar) {
      const targetId = toolbar.getAttribute('data-md-toolbar')
      const textarea = document.getElementById(targetId)
      if (!textarea) return

      const counter = document.querySelector(`[data-editor-counter="${targetId}"]`)
      const updateCounter = function () {
        if (counter) {
          counter.textContent = `${textarea.value.length} 字`
        }
      }
      textarea.addEventListener('input', updateCounter)
      updateCounter()

      toolbar.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-md-action]')
        if (!btn) return
        const action = btn.getAttribute('data-md-action')
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const selected = textarea.value.slice(start, end)
        let replacement = ''
        let cursorStart = start
        let cursorEnd = end

        if (action === 'heading') {
          const text = selected || '标题文本'
          replacement = `\n## ${text}\n`
          cursorStart = start + 4
          cursorEnd = cursorStart + text.length
        } else if (action === 'bold') {
          const text = selected || '加粗文本'
          replacement = `**${text}**`
          cursorStart = start + 2
          cursorEnd = cursorStart + text.length
        } else if (action === 'italic') {
          const text = selected || '斜体文本'
          replacement = `*${text}*`
          cursorStart = start + 1
          cursorEnd = cursorStart + text.length
        } else if (action === 'code') {
          const text = selected || 'code'
          replacement = `\`${text}\``
          cursorStart = start + 1
          cursorEnd = cursorStart + text.length
        } else if (action === 'codeblock') {
          const text = selected || '// 在此输入代码'
          replacement = `\n\`\`\`js\n${text}\n\`\`\`\n`
          cursorStart = start + 7
          cursorEnd = cursorStart + text.length
        } else if (action === 'quote') {
          const text = selected || '引用内容'
          replacement = `\n> ${text}\n`
          cursorStart = start + 3
          cursorEnd = cursorStart + text.length
        } else if (action === 'link') {
          const text = selected || '链接描述'
          replacement = `[${text}](https://example.com)`
          cursorStart = start + 1
          cursorEnd = cursorStart + text.length
        } else if (action === 'list') {
          const text = selected || '列表项'
          replacement = `\n- ${text}`
          cursorStart = start + 3
          cursorEnd = cursorStart + text.length
        } else {
          return
        }

        textarea.value = textarea.value.slice(0, start) + replacement + textarea.value.slice(end)
        textarea.focus()
        textarea.setSelectionRange(cursorStart, cursorEnd)
        textarea.dispatchEvent(new Event('input', { bubbles: true }))
      })
    })
  }

  function initDraftStorage () {
    const form = document.querySelector('form[data-draft-key]')
    if (!form) return

    const key = form.getAttribute('data-draft-key')
    const titleInput = form.querySelector('[name="title"]')
    const contentInput = form.querySelector('[name="content"]')
    const banner = document.querySelector('[data-draft-banner]')
    const clearBtn = document.querySelector('[data-draft-clear]')
    if (!titleInput || !contentInput) return

    const readDraft = function () {
      try {
        const raw = window.sessionStorage.getItem(key)
        return raw ? JSON.parse(raw) : null
      } catch (err) {
        return null
      }
    }

    const saveDraft = function () {
      try {
        if (!titleInput.value && !contentInput.value) {
          window.sessionStorage.removeItem(key)
          return
        }
        window.sessionStorage.setItem(key, JSON.stringify({
          title: titleInput.value,
          content: contentInput.value
        }))
      } catch (err) {
        // Ignore storage quota or private mode errors
      }
    }

    const clearDraft = function () {
      try {
        window.sessionStorage.removeItem(key)
      } catch (err) {
        // Ignore storage errors
      }
    }

    const restored = readDraft()
    if (restored && (restored.title || restored.content) && !titleInput.value && !contentInput.value) {
      titleInput.value = restored.title || ''
      contentInput.value = restored.content || ''
      contentInput.dispatchEvent(new Event('input', { bubbles: true }))
      if (banner) banner.hidden = false
    }

    let timer = null
    const scheduleSave = function () {
      window.clearTimeout(timer)
      timer = window.setTimeout(saveDraft, 250)
    }

    titleInput.addEventListener('input', scheduleSave)
    contentInput.addEventListener('input', scheduleSave)

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        clearDraft()
        titleInput.value = ''
        contentInput.value = ''
        contentInput.dispatchEvent(new Event('input', { bubbles: true }))
        if (banner) banner.hidden = true
      })
    }

    form.addEventListener('blog:valid-submit', clearDraft)
  }

  function setFieldError (form, fieldName, message) {
    const errorEl = form.querySelector(`[data-error-for="${fieldName}"]`)
    const inputEl = form.querySelector(`[name="${fieldName}"]`)
    const fieldEl = inputEl ? inputEl.closest('.blog-field') : null

    if (errorEl) {
      errorEl.textContent = message || ''
      errorEl.hidden = !message
    }
    if (fieldEl) {
      fieldEl.classList.toggle('is-invalid', Boolean(message))
    }
  }

  function validateForm (form) {
    const type = form.getAttribute('data-validate-form')
    const errors = {}

    if (type === 'signin') {
      const name = (form.querySelector('[name="name"]').value || '').trim()
      const password = form.querySelector('[name="password"]').value || ''
      if (!name.length) errors.name = '请填写用户名'
      if (!password.length) errors.password = '请填写密码'
    } else if (type === 'signup') {
      const name = form.querySelector('[name="name"]').value || ''
      const password = form.querySelector('[name="password"]').value || ''
      const repassword = form.querySelector('[name="repassword"]').value || ''
      const bio = form.querySelector('[name="bio"]').value || ''
      const avatarInput = form.querySelector('[name="avatar"]')
      const avatarFile = avatarInput && avatarInput.files && avatarInput.files[0]

      if (!(name.length >= 1 && name.length <= 10)) {
        errors.name = '名字请限制在 1-10 个字符'
      }
      if (password.length < 6) {
        errors.password = '密码至少 6 个字符'
      }
      if (password !== repassword) {
        errors.repassword = '两次输入密码不一致'
      }
      if (!avatarFile) {
        errors.avatar = '请选择头像图片'
      } else if (avatarFile.type && avatarFile.type.indexOf('image/') !== 0) {
        errors.avatar = '头像文件必须是图片格式'
      }
      if (!(bio.length >= 1 && bio.length <= 30)) {
        errors.bio = '个人简介请限制在 1-30 个字符'
      }
    } else if (type === 'post') {
      const title = (form.querySelector('[name="title"]').value || '').trim()
      const content = (form.querySelector('[name="content"]').value || '').trim()
      if (!title.length) errors.title = '请填写标题'
      if (!content.length) errors.content = '请填写内容'
    } else if (type === 'comment') {
      const content = (form.querySelector('[name="content"]').value || '').trim()
      if (!content.length) errors.content = '请填写留言内容'
    }

    const errorFields = form.querySelectorAll('[data-error-for]')
    errorFields.forEach(function (el) {
      const fieldName = el.getAttribute('data-error-for')
      setFieldError(form, fieldName, errors[fieldName] || '')
    })

    const firstKey = Object.keys(errors)[0]
    if (firstKey) {
      const firstInput = form.querySelector(`[name="${firstKey}"]`)
      if (firstInput && typeof firstInput.focus === 'function') {
        firstInput.focus()
      }
      return false
    }

    return true
  }

  function initFormValidation () {
    const forms = document.querySelectorAll('form[data-validate-form]')
    forms.forEach(function (form) {
      form.addEventListener('input', function (e) {
        if (e.target && e.target.name) {
          setFieldError(form, e.target.name, '')
        }
      })

      form.addEventListener('change', function (e) {
        if (e.target && e.target.name) {
          setFieldError(form, e.target.name, '')
        }
      })

      form.addEventListener('submit', function (e) {
        if (form.dataset.submitting === '1') {
          e.preventDefault()
          return
        }

        if (!validateForm(form)) {
          e.preventDefault()
          return
        }

        form.dataset.submitting = '1'
        form.dispatchEvent(new CustomEvent('blog:valid-submit'))

        const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]')
        if (submitBtn) {
          const loadingText = submitBtn.getAttribute('data-loading-text') || '提交中…'
          submitBtn.disabled = true
          submitBtn.classList.add('is-loading')
          if (submitBtn.tagName === 'INPUT') {
            submitBtn.value = loadingText
          } else {
            submitBtn.textContent = loadingText
          }
        }
      })
    })
  }

  function initHistoryBack () {
    const buttons = document.querySelectorAll('[data-history-back]')
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (window.history.length > 1) {
          window.history.back()
        } else {
          window.location.href = '/posts'
        }
      })
    })
  }

  function init () {
    initAvatarFallbacks()
    initDropdowns()
    initAvatarPopovers()
    initAlerts()
    initConfirmModal()
    initExcerptFades()
    initSignupEnhancements()
    initMarkdownToolbar()
    initDraftStorage()
    initFormValidation()
    initHistoryBack()
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
