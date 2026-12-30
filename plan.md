# Desenvolvimento de jogo — Restaurante cooperativo multiplayer

Atue como um desenvolvedor sênior de jogos, especialista em game design, desenvolvimento web, computação gráfica 3D e multiplayer em tempo real.

Crie um jogo funcional para navegador, inspirado nas mecânicas cooperativas de Overcooked, mas com identidade visual própria e um sistema expandido de gastronomia, confeitaria e coquetelaria.

O jogo deve priorizar diversão, caos organizado, trabalho em equipe, gerenciamento de tempo e evolução de dificuldade.

## 1. Direção artística

- Perspectiva isométrica com câmera ortográfica.
- Cenários, personagens, ingredientes e equipamentos modelados em 3D, renderizados com estética pixel art.
- Estilo visual 3D pixelado, com baixa resolução de renderização, texturas pixeladas e filtro nearest-neighbor.
- Personagens carismáticos, estilizados, com proporções exageradas e pequenas animações.
- Paleta de cores vibrante, aconchegante e agradável.
- Ingredientes e equipamentos facilmente identificáveis visualmente.
- Sombras suaves, iluminação ambiente e efeitos de partículas pixelados.
- Animações de corte, preparo, cozimento, fritura, mistura, limpeza e entrega.
- Interface visual integrada à estética do jogo.
- Não reutilizar personagens, mapas, logotipos ou recursos proprietários de Overcooked.

## 2. Conceito principal

Os jogadores trabalham em um estabelecimento gastronômico que recebe pedidos simultâneos de comidas, sobremesas e bebidas.

Cada pedido possui uma receita específica, composta por diferentes ingredientes, processos de preparação e formas de apresentação.

Os jogadores precisam coletar, processar, combinar, cozinhar, montar e entregar os pedidos antes que o tempo expire.

O jogo deve incentivar a divisão espontânea de tarefas entre os jogadores, sem obrigá-los a escolher uma função fixa.

Um jogador pode assumir a cozinha, outro o bar, outro a confeitaria e outro a organização e entrega dos pedidos, podendo trocar de função a qualquer momento.

## 3. Sistema de movimentação e interação

Implemente:

- Movimentação fluida em oito direções.
- Colisão entre personagens, equipamentos e elementos do cenário.
- Possibilidade de correr utilizando uma habilidade de dash com pequeno tempo de recarga.
- Possibilidade de carregar um item, ingrediente ou recipiente por vez.
- Possibilidade de colocar objetos sobre bancadas.
- Possibilidade de entregar objetos diretamente a outros jogadores.
- Possibilidade de arremessar ingredientes compatíveis.
- Interações contextuais com equipamentos próximos.
- Destaque visual do objeto ou equipamento com o qual o jogador pode interagir.
- Barras de progresso durante ações que exigem tempo.

Controles iniciais:

- WASD: movimentação.
- E: pegar, colocar ou entregar objetos.
- Espaço: processar ingredientes ou utilizar equipamentos.
- Shift: dash.
- Q: arremessar ingrediente.
- Esc: menu.

Adicionar suporte a controles gamepad e configuração de teclas em etapas posteriores.

## 4. Sistema de ingredientes

Crie um sistema modular de ingredientes, no qual cada ingrediente possa assumir diferentes estados de preparação.

Estados possíveis:

- Inteiro.
- Cortado.
- Picado.
- Fatiado.
- Ralado.
- Descascado.
- Amassado.
- Espremido.
- Triturado.
- Batido.
- Misturado.
- Cozido.
- Frito.
- Assado.
- Grelhado.
- Derretido.
- Resfriado.
- Congelado.
- Queimado.

Cada ingrediente deve possuir propriedades que determinem quais transformações são possíveis.

Por exemplo, um limão pode ser cortado, espremido ou utilizado como decoração. Uma batata pode ser cortada, frita, cozida ou amassada.

Não permitir transformações incompatíveis.

## 5. Estações de trabalho

Implemente estações interativas com funções específicas:

### Cozinha

- Caixas de ingredientes.
- Bancadas.
- Tábuas de corte.
- Fogões.
- Fornos.
- Fritadeiras.
- Chapas e grelhas.
- Panelas e frigideiras.

### Bar e coquetelaria

- Estação de bebidas.
- Espremedor de frutas.
- Liquidificador.
- Coqueteleira.
- Copo de mistura.
- Máquina de gelo.
- Dispensador de bebidas.
- Estação de decoração de drinks.

### Confeitaria

- Batedeira.
- Forno de confeitaria.
- Máquina de sorvete.
- Geladeira.
- Freezer.
- Estação de montagem e decoração.

### Estações compartilhadas

- Pia para lavar utensílios.
- Lixeira.
- Dispensador de pratos, copos e recipientes.
- Balcão de entrega de pedidos.
- Extintor de incêndio.

Cada estação deve possuir regras próprias de funcionamento, capacidade, tempo de processamento e feedback visual.

## 6. Sistema de receitas

As receitas devem ser definidas por estruturas de dados reutilizáveis, preferencialmente JSON ou objetos TypeScript, permitindo adicionar novas receitas sem modificar a lógica central do jogo.

Cada receita deve possuir:

- Nome.
- Categoria.
- Ícone.
- Ingredientes obrigatórios.
- Estado necessário de cada ingrediente.
- Processos de preparação.
- Ordem de execução, quando relevante.
- Recipiente adequado.
- Tempo limite.
- Pontuação base.
- Nível de dificuldade.
- Decorações obrigatórias ou opcionais.

Exemplos de receitas:

### Comidas

**Hambúrguer**
- Pão.
- Carne grelhada.
- Alface cortada.
- Tomate fatiado.
- Montagem em prato.

**Batata frita**
- Batata cortada.
- Fritura.
- Montagem em recipiente.

**Pizza**
- Massa.
- Molho de tomate.
- Queijo ralado.
- Montagem e cozimento no forno.

### Drinks e bebidas

**Caipirinha**
- Limão cortado.
- Açúcar.
- Cachaça.
- Limão e açúcar macerados.
- Gelo.
- Mistura em copo adequado.

**Mojito**
- Hortelã.
- Limão.
- Açúcar.
- Rum.
- Água com gás.
- Gelo.
- Mistura e decoração.

**Piña colada**
- Abacaxi.
- Leite de coco.
- Rum.
- Gelo.
- Processamento no liquidificador.
- Montagem em taça.

**Limonada**
- Limão espremido.
- Água.
- Açúcar.
- Gelo.

### Sobremesas

**Brownie com sorvete**
- Massa de chocolate preparada.
- Brownie assado.
- Sorvete.
- Calda de chocolate.
- Montagem em prato.

**Milkshake**
- Leite.
- Sorvete.
- Chocolate.
- Processamento no liquidificador.
- Montagem em copo.

**Salada de frutas**
- Morango cortado.
- Banana cortada.
- Maçã cortada.
- Combinação em tigela.

Permitir que diferentes receitas compartilhem ingredientes e equipamentos, criando gargalos e situações que exijam comunicação entre os jogadores.

## 7. Sistema de pedidos

Os pedidos devem aparecer na parte superior da interface em cartões contendo:

- Nome da receita.
- Imagem do produto final.
- Ícones dos ingredientes.
- Estados de preparação necessários.
- Barra de tempo restante.
- Indicador de urgência.

Existem dois tipos de temporizadores:

- Tempo total da partida.
- Tempo individual de cada pedido.

Implementar pedidos simples e pedidos combinados, como um hambúrguer acompanhado de batata frita, caipirinha e sobremesa.

Pedidos entregues corretamente geram pontos e gorjetas proporcionais à velocidade de entrega.

Pedidos incorretos ou expirados geram penalidades.

Entregas corretas consecutivas aumentam o multiplicador de pontuação.

## 8. Sistema de dificuldade e caos

Adicionar progressivamente situações que dificultem a organização da equipe:

- Alimentos queimando quando esquecidos.
- Incêndios em equipamentos.
- Bebidas derramadas.
- Chão escorregadio.
- Louça e copos sujos acumulados.
- Equipamentos compartilhados entre diferentes receitas.
- Bancadas com espaço limitado.
- Ingredientes descartados incorretamente.
- Pedidos simultâneos.
- Pedidos prioritários.
- Alterações dinâmicas no cenário.

Essas mecânicas devem gerar situações divertidas e imprevisíveis, sem tornar o jogo injusto.

## 9. Multiplayer cooperativo

O jogo deve suportar de um a quatro jogadores simultâneos.

Implementar:

- Modo individual.
- Multiplayer cooperativo online em tempo real.
- Criação de salas privadas.
- Entrada por código de sala ou link de convite.
- Lobby com seleção de personagem.
- Indicador de jogadores conectados.
- Sistema de confirmação de jogadores prontos.
- Sincronização de posições, ingredientes, equipamentos, pedidos e pontuação.
- Tratamento de desconexões e reconexões.
- Identificação visual de cada jogador por cor e nome.

Utilizar arquitetura multiplayer com servidor autoritativo para evitar inconsistências e duplicação de objetos.

O multiplayer deve ser realmente funcional entre navegadores diferentes, e não apenas uma simulação visual.

A dificuldade deve ser ajustada de acordo com a quantidade de jogadores.

## 10. Cenários e progressão

Crie uma arquitetura que permita adicionar diferentes mapas e estabelecimentos, como:

- Hamburgueria.
- Cafeteria.
- Bar de praia.
- Restaurante italiano.
- Confeitaria.
- Pub.
- Food truck.
- Restaurante de luxo.
- Bar de hotel.
- Festival gastronômico.

Cada cenário deve possuir layout, receitas, equipamentos e desafios próprios.

O sistema de progressão deve incluir:

- Avaliação de uma a três estrelas por partida.
- Desbloqueio de novos cenários.
- Novas receitas.
- Novos personagens.
- Personalizações cosméticas.
- Recordes de pontuação.

## 11. Modos de jogo

- Campanha cooperativa: fases com dificuldade progressiva.
- Partida rápida: escolha de mapa e duração.
- Modo infinito: dificuldade crescente até a equipe não conseguir acompanhar os pedidos.
- Modo treinamento: prática de receitas sem pressão de tempo.

## 12. Interface e experiência do usuário

Crie uma interface funcional contendo:

- Menu principal.
- Seleção de modo de jogo.
- Criação e entrada em salas.
- Seleção de personagem.
- Seleção de cenário.
- Livro de receitas ilustrado.
- Tutorial interativo.
- HUD durante a partida.
- Cronômetro.
- Pontuação.
- Multiplicador.
- Tela de resultados.
- Configurações de áudio e controles.

Utilize feedback visual e sonoro para ações bem-sucedidas, erros, pedidos urgentes e equipamentos que precisam de atenção.

A interface deve estar inicialmente em português brasileiro, com estrutura preparada para internacionalização.

## 13. Requisitos técnicos

Desenvolva o jogo utilizando tecnologias compatíveis com navegadores modernos.

Stack sugerida:

- TypeScript.
- Three.js para renderização 3D.
- React para menus e interfaces.
- Vite para desenvolvimento e build.
- Node.js e Socket.IO ou WebSockets para multiplayer.

Utilize uma arquitetura modular, separando:

- Renderização.
- Movimentação.
- Colisões.
- Interações.
- Ingredientes.
- Receitas.
- Equipamentos.
- Pedidos.
- Pontuação.
- Multiplayer.
- Interface.
- Áudio.
- Gerenciamento de fases.

Priorize desempenho, buscando 60 FPS em computadores intermediários.

Utilize modelos 3D procedurais ou recursos originais simples inicialmente, evitando dependências de assets externos indisponíveis.

O jogo não deve depender de chamadas a modelos de inteligência artificial durante as partidas.

## 14. Estratégia de implementação

Não tente implementar todos os recursos simultaneamente.

Comece construindo uma versão mínima jogável (MVP), contendo:

- Um cenário isométrico que combine cozinha, bar e confeitaria.
- Um personagem controlável.
- Movimentação e colisões.
- Sistema de coleta e transporte de ingredientes.
- Bancadas interativas.
- Estações de processamento.
- Seis receitas funcionais: duas comidas, dois drinks e duas sobremesas.
- Sistema de pedidos aleatórios.
- Cronômetro de partida de três minutos.
- Pontuação.
- Tela de resultados.
- Estética 3D pixel art.

Após validar o funcionamento completo do ciclo de gameplay, implemente o multiplayer online para até quatro jogadores e expanda os demais sistemas.

## 15. Instruções de execução

Gere código funcional e executável, não apenas um documento conceitual ou uma representação visual do jogo.

Comece implementando a primeira versão jogável imediatamente.

Não crie botões sem funcionalidade, interfaces que simulam recursos inexistentes ou sistemas multiplayer fictícios.

Teste as principais interações e corrija erros de execução.

Caso algum recurso dependa de infraestrutura externa, informe claramente qual infraestrutura é necessária e como configurá-la.

Preserve os recursos que já estiverem funcionando ao implementar novas funcionalidades.

O resultado deve transmitir a sensação de um jogo independente comercial, divertido, responsivo, visualmente consistente e com potencial de expansão.