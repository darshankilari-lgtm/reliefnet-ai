export const QUOTES: { text: string; author: string }[] = [
  { text: "Be the change that you wish to see in the world.", author: "Mahatma Gandhi" },
  { text: "The best way to find yourself is to lose yourself in the service of others.", author: "Mahatma Gandhi" },
  { text: "Alone we can do so little; together we can do so much.", author: "Helen Keller" },
  { text: "We rise by lifting others.", author: "Robert Ingersoll" },
  { text: "Small acts, when multiplied by millions of people, can transform the world.", author: "Howard Zinn" },
  { text: "Never doubt that a small group of thoughtful citizens can change the world.", author: "Margaret Mead" },
  { text: "If you want to lift yourself up, lift up someone else.", author: "Booker T. Washington" },
];

export const randomQuote = () => QUOTES[Math.floor(Math.random() * QUOTES.length)];
