import estilos from './FaixaDemo.module.css'

/** Faixa no topo da demonstração pública: ela só lê, não grava. Aparece quando `modoSomenteLeitura()` é verdadeiro. */
export function FaixaDemo() {
  return (
    <p role="note" className={estilos.faixa} data-testid="faixa-demo">
      <strong>Demonstração somente leitura.</strong> Dá para navegar, buscar e comparar; cadastrar, importar e favoritar só
      rodando o projeto localmente. Todos os dados são fictícios.
    </p>
  )
}
