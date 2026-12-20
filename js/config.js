// A URL /exec é pública; nunca coloque senhas, tokens ou segredos neste arquivo.
window.GETEC_CONFIG = Object.freeze({
  urlApi: "https://script.google.com/macros/s/AKfycbwgdVegC10uLgRMQWvgXaocu2ePNlYIusTMqv-3dN3IcJxZMO6RBpEuKNaDl6JnV79RcQ/exec",
  // Opcional: ID de uma publicação ativa na aba fotos, para a caricatura coletiva.
  // O carregamento será autenticado pela API, não por um link público do Drive.
  caricaturaColetivaFotoId: "",
  // A data vem da aba configuracoes. Não inventamos uma data de inauguração.
  // Textos abaixo são uma proposta inicial, editável por Bruno.
  historia: [
    "Em 2026, nossos caminhos se cruzaram na GETEC. Entre desafios, aprendizados, conquistas e muitas conversas, construímos mais do que soluções de tecnologia: construímos uma história em comum.",
    "Dados, desenvolvimento e infraestrutura foram os pilares do nosso trabalho. Mas foram as pessoas, cada uma com seu jeito e sua contribuição, que fizeram dessa equipe algo especial.",
    "Este espaço nasceu para que essa conexão sobreviva ao tempo e à distância. Volte quando quiser, conte como você está, compartilhe uma lembrança ou deixe uma mensagem para o futuro."
  ],
  contatoSuporte: "" // Opcional: endereço de e-mail pessoal autorizado para recuperação administrativa.
});
