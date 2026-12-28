/** På telefon og tablet: rul op til det, der sker nu, når billedet skifter. */
export function scrollToStage() {
  if (window.matchMedia('(pointer: coarse)').matches) window.scrollTo({ top: 0, behavior: 'smooth' })
}
