export const MIKU_NEWSLETTER_JID = '120363429448034980@newsletter'

const BAILEYS_DEFAULT_NEWSLETTER_JID = '120363401404146384@newsletter'

export async function removeBaileysDefaultNewsletter(sock) {
  if (typeof sock?.newsletterUnfollow !== 'function') {
    console.warn('[Newsletter] Baileys no expone newsletterUnfollow; no se pudo quitar el canal predeterminado.')
    return
  }

  try {
    if (typeof sock.isFollowingNewsletter === 'function' &&
        !(await sock.isFollowingNewsletter(BAILEYS_DEFAULT_NEWSLETTER_JID))) return
    await sock.newsletterUnfollow(BAILEYS_DEFAULT_NEWSLETTER_JID)
  } catch (error) {
    console.warn('[Newsletter] No se pudo dejar de seguir el canal predeterminado de Baileys:', error?.message || error)
  }
}
