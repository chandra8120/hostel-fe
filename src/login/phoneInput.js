export const phoneInput = {
  type: 'tel',
  maxLength: 16,
  onChange(event) {
    const input = event.currentTarget;
    const value = input.value;
    const prefix = value.startsWith('+') ? '+' : '';
    const digits = value.replace(/[^0-9]/g, '').slice(0, 15);
    const phone = prefix + digits;
    if (phone !== value) input.value = phone;
  },
};
