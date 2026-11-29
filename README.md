<div align="center">

# 🌌 Feira Tech UGB — Sistema Solar 3D

**Um simulador 3D interativo que ensina, na prática, como a Computação Gráfica organiza objetos em uma hierarquia de transformações.**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebGL](https://img.shields.io/badge/WebGL-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://developer.mozilla.org/pt-BR/docs/Web/API/WebGL_API)
[![License: MIT](https://img.shields.io/badge/License-MIT-25FF6E?style=for-the-badge)](LICENSE)
[![Demo](https://img.shields.io/badge/Demo-Online-25FF6E?style=for-the-badge&logo=githubpages&logoColor=white)](https://ohcarlos.github.io/feira-tech2/)

</div>

---

## 📖 Sobre o projeto

Este projeto foi criado para o estande da disciplina de **Computação Gráfica** na **Feira Tech UGB**. A proposta é mostrar, de forma visual e divertida, uma ideia central de qualquer cena 3D: **objetos podem ser "filhos" de outros objetos**, e herdam o movimento dos seus pais.

No simulador, o visitante observa três astros:

1. **Sol** — o objeto **pai**, a raiz da hierarquia.
2. **Terra** — **filha** do Sol: orbita ao redor dele.
3. **Lua** — **neta** do Sol e filha da Terra: acompanha a Terra e ainda orbita ao redor dela.

Nenhuma órbita é "programada" movendo a Terra ou a Lua diretamente. O que se gira são os **grupos pais**, e os filhos vão junto automaticamente, exatamente como funciona em engines de jogos, softwares de animação e modelagem 3D.

Todos os astros são desenhados **proceduralmente por shaders GLSL**: não existe nenhuma textura ou imagem externa. O plasma do Sol, os continentes e as nuvens da Terra e as crateras da Lua são calculados na placa de vídeo a cada frame.

> Este projeto é o segundo da equipe na Feira Tech UGB, complementar ao fliperama **[Crie Sua Nave](https://ohcarlos.github.io/feira-tech-ugb/)**, que apresenta o caminho do *pixel ao jogo* em 2D.

---

## 🌐 Demo

Veja funcionando no navegador: **https://laurasferreiras.github.io/feira-tech-sistema-solar/**

---

## 🎮 Screenshots

| Simulador do Sistema Solar |
| :---: |
| ![Simulador](screenshots/01-simulador.png) |

---

## ✨ Funcionalidades

- 🌞 **Sol procedural** com plasma animado, corona luminosa e protuberâncias.
- 🌍 **Terra procedural** com continentes, oceanos, camada de nuvens independente e atmosfera brilhante.
- 🌙 **Lua procedural** com crateras e relevo.
- 🌳 **Árvore de objetos** (Sol → Terra → Lua) que mostra a hierarquia e permite selecionar cada astro.
- 🖱️ **Seleção por clique direto na cena** usando raycasting.
- 📝 **Cartão informativo** que explica o papel do objeto selecionado na hierarquia.
- ⏱️ **Controle de velocidade** de 0x a 3x, com botão de pausar e continuar.
- 🔦 **Destaque da hierarquia**, que realça o objeto pai e explica a relação entre os astros.
- ◌ **Órbitas tracejadas** que podem ser ligadas e desligadas.
- ↻ **Botão reiniciar** que devolve câmera, órbitas e seleção ao estado inicial.
- 🎥 **Câmera livre**: arraste para girar, use o scroll para aproximar ou afastar.
- ✨ **Campo de 1.600 estrelas**, névoa no espaço e iluminação pontual vinda do Sol.
- 📺 **Visual arcade** com neon, grade de fundo e efeito de scanlines (CRT), no mesmo estilo do projeto *Crie Sua Nave*.

---

## 🧠 Conceitos ensinados

| Conceito | Como aparece no projeto |
| --- | --- |
| **Hierarquia de objetos (grafo de cena)** | Sol → Terra → Lua, com a árvore de objetos na interface |
| **Transformações** | Translação (posição) e rotação (giro) aplicadas a cada objeto |
| **Herança de transformação** | Ao girar o pai, os filhos se movem junto; a Lua herda o movimento da Terra |
| **Rotação própria × órbita** | Cada astro gira em torno de si mesmo e, separadamente, o grupo pai gira em torno do centro |
| **Câmera e projeção em perspectiva** | Câmera de 45° de campo de visão, controlada pelo usuário |
| **Iluminação** | Luz pontual no Sol ilumina Terra e Lua; luz ambiente suave no restante |
| **Shaders (GLSL)** | Vertex e fragment shaders desenham cada astro direto na GPU |
| **Ruído procedural (Simplex noise)** | Gera plasma, continentes, nuvens e crateras sem usar texturas |
| **Raycasting** | Um raio é lançado da câmera até o ponto clicado para descobrir qual objeto foi atingido |
| **Delta time** | O movimento usa o tempo entre frames, mantendo a velocidade igual em qualquer computador |
| **Loop de animação** | `requestAnimationFrame` redesenha a cena a cada frame |

---

## 🧩 Como a hierarquia funciona

A cena é montada como uma árvore. Cada grupo é "pai" do que está dentro dele:

```
Sol (sunGroup)
 └── earthOrbit        ← gira em torno do Sol
      └── Terra        ← posicionada a 18 unidades do Sol
           └── moonOrbit   ← gira em torno da Terra
                └── Lua    ← posicionada a 3,3 unidades da Terra
```

No laço de animação, apenas os grupos pais são rotacionados:

```js
earthOrbit.rotation.y += delta * speed * 0.24;  // Terra orbita o Sol
moonOrbit.rotation.y  += delta * speed * 1.35;  // Lua orbita a Terra
```

Como a Lua está **dentro** do grupo da Terra, ela é carregada pela órbita da Terra ao redor do Sol e, ao mesmo tempo, gira ao redor da Terra. Isso é a **herança de transformações** em ação.

---

## 🕹️ Controles

### Câmera e cena
| Ação | Como fazer |
| --- | --- |
| Girar a câmera | Arrastar com o botão esquerdo do mouse |
| Aproximar ou afastar | Scroll do mouse |
| Selecionar um astro | Clicar nele na cena ou na árvore de objetos |

### Painel de controle
| Controle | O que faz |
| --- | --- |
| **Velocidade** (slider) | Ajusta a velocidade da simulação de 0x a 3x |
| **⏸ PAUSAR / ▶ CONTINUAR** | Congela e retoma o movimento |
| **◎ HIERARQUIA** | Destaca a relação pai → filho → neto |
| **◌ ÓRBITAS** | Mostra ou esconde as linhas de órbita |
| **↻ REINICIAR** | Volta câmera, órbitas e seleção ao início |

---

## 🛠️ Tecnologias

- **HTML5** semântico
- **CSS3** com variáveis, grid, flexbox, animações e efeito de scanlines CRT
- **JavaScript moderno (ES Modules)** com `import map`
- **[Three.js](https://threejs.org/) r160** para cena, câmera, luzes, geometrias e `OrbitControls`
- **WebGL + GLSL** com `ShaderMaterial` para os astros procedurais
- **requestAnimationFrame** e delta time no loop de animação
- **Google Fonts** (Press Start 2P e Share Tech Mono) com fallback para monospace

---

## 🚀 Como executar

> ⚠️ Este projeto usa **ES Modules**. Navegadores bloqueiam módulos quando o arquivo é aberto direto (`file://`), então é preciso servir a pasta por um servidor local. Também é necessária **conexão com a internet**, pois o Three.js e as fontes são carregados por CDN.

### Opção 1 — Servidor local com Python
```bash
python -m http.server 8080
```

### Opção 2 — Servidor local com Node.js
```bash
npx serve .
```

### Opção 3 — Extensão Live Server (VS Code)
Abra a pasta no VS Code e clique em **Go Live**.

Depois acesse `http://localhost:8080` (ou o endereço indicado pela ferramenta).

### GitHub Pages

O projeto já está pronto para o GitHub Pages (o arquivo `.nojekyll` desativa o processamento do Jekyll).

Para publicar: **Settings → Pages**, selecione a branch `main` e a pasta `/ (root)`.

---

## 📁 Estrutura do projeto

```
feira-tech-ugb-solar/
├── index.html            # Estrutura da página: painel de controle e visualização 3D
├── css/
│   └── style.css         # Visual arcade, neon, grade de fundo e scanlines CRT
├── js/
│   └── main.js           # Cena Three.js, shaders, hierarquia, eventos e loop de animação
├── screenshots/          # Imagens usadas neste README
│   └── 01-simulador.png
├── .gitignore
├── .nojekyll             # Necessário para o GitHub Pages
├── LICENSE               # Licença MIT
└── README.md
```

O `main.js` é dividido em seções numeradas: setup básico, iluminação e estrelas, noise GLSL, Sol, Terra, Lua, órbitas, estado e textos, eventos de interface, seleção por clique, redimensionamento e loop de animação.

---

## 🔮 Melhorias futuras

- Adicionar os demais planetas do Sistema Solar, com luas próprias
- Controle independente de velocidade para cada órbita
- Modo "visão de câmera" seguindo a Terra ou a Lua
- Painel que mostre a matriz de transformação de cada objeto em tempo real
- Texturas reais da NASA como alternativa aos shaders procedurais
- Exportar uma captura de tela da cena em PNG

---

## 👥 Equipe

Projeto desenvolvido para a primeira **Feira Tech UGB** apresentando a disciplina de **Computação Gráfica**.

- Carlos Eduardo de Ataide Pedro
- Gleidson da Silva Ribeiro
- Laura Ferreira de Souza
- Vitor Silva Lourenço
- Lucas Leite Garcia Rebelo

---

## 🙏 Créditos

- Função de ruído **Simplex 3D** em GLSL por Ashima Arts e Stefan Gustavson (licença MIT).
- [Three.js](https://threejs.org/) pela biblioteca 3D.

---

## 📄 Licença

Este projeto está sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
