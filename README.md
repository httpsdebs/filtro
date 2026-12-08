# Filtros CSS

Painel de exploração dos seis efeitos CSS do exercício original, com busca, tags e ordenação.

## O que mudou

- Seis efeitos originais com prévias, sintaxe em monoespaçada e opção de comparar com a imagem sem filtro.
- Busca instantânea, combinação de tags, ordenação e contador de resultados.
- Grade adaptável e controles acessíveis por teclado.

## Como visualizar

- Página do projeto, quando o GitHub Pages estiver ativo: [Filtros CSS](https://httpsdebs.github.io/filtro/).
- Para publicar por branch, abra **Settings → Pages**, selecione **Deploy from a branch** e escolha `main` com a pasta `/(root)`. Se já houver um workflow de Pages configurado, mantenha a origem em **GitHub Actions**.
- Para testar localmente, execute `python3 -m http.server 8000` na raiz e visite [localhost:8000](http://localhost:8000).

## Versão original

[Abrir a versão original](./css%20filter/filter.html).

## Transições do painel

Ao combinar busca ou tags, os cartões visíveis que saem do resultado se dissolvem em partículas no Canvas enquanto o grid se reorganiza. As novas entradas usam um recorte poligonal. Com movimento reduzido, a atualização é imediata. O Canvas é decorativo e o contador continua acessível.

## Mesa analítica

A barra de distribuição mostra quantos resultados contêm cada tag e permite alternar as tags. Use **Ctrl/Cmd+K** ou **/** para ir à busca. Ao excluir um resultado, o Canvas compõe uma impressão local do cartão com a imagem e os rótulos e a divide em fragmentos com gravidade, rotação e repulsão pelo ponteiro. Os cartões remanescentes se reorganizam com molas amortecidas. A composição continua local mesmo quando a imagem precisa de fallback. Com movimento reduzido, o filtro e a ordenação são imediatos.
