# Gateway privado ECOPOINT 3D

Para a feira, inicie pelo arquivo INICIAR_ECOPOINT_SITE.bat do projeto ao lado. A máquina fica em http://127.0.0.1:3081. O acesso ecopoint emitido pelo iniciador protege o HTML, os recursos e a API no gateway. QR, teclado e ciclos vinculados à conta usam o banco isolado da feira.

Para publicação independente, siga ECOPOINT_SITE/docs/PUBLICACAO.md, ECOPOINT_SITE/docs/INTEGRACAO_ONLINE.md e ECOPOINT_SITE/docs/OPERACAO_FINAL.md. Mantenha simulator/dist no projeto e use Node.js 24. As variáveis de exemplo estão em .env.example.

Para recompilar, execute npm --prefix simulator ci e npm --prefix simulator run build. Para testar o motor e a interação, execute npm --prefix simulator test. O Vite é uma ferramenta de desenvolvimento local. Para acesso privado use sempre o gateway Next.js.
