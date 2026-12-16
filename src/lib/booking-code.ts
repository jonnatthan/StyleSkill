export function generateBookingCode(businessName: string): string {
  const lettersOnly = businessName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase();

  // Usar prefijo de 3 letras (para "Salón Aura" tomar "AUR" si empieza por Salon, sino primeras 3)
  let prefix = lettersOnly.slice(0, 3);
  if (lettersOnly.startsWith("SALON") && lettersOnly.length >= 8) {
    prefix = lettersOnly.slice(5, 8);
  }
  prefix = prefix.padEnd(3, "X");

  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${digits}`;
}
