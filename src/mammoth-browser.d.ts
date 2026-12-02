// Le bundle navigateur de mammoth n'a pas de types propres : on réutilise ceux du paquet principal.
declare module 'mammoth/mammoth.browser' {
  import mammoth from 'mammoth'
  export default mammoth
}
