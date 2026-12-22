import contactosConfig from '../../../config/contactos.json';

export interface ContactoItem {
  id: string;
  nombre: string;
  telefono: string;
  correo: string;
  etiqueta?: string;
}

const CONTACTOS_STORAGE_KEY = 'crr_contactos_v1';

export function cargarContactos(): ContactoItem[] {
  try {
    const raw = localStorage.getItem(CONTACTOS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ContactoItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to config
  }
  return contactosConfig.contactos;
}

export function guardarContactos(lista: ContactoItem[]): void {
  try {
    localStorage.setItem(CONTACTOS_STORAGE_KEY, JSON.stringify(lista));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event('crr-contactos-updated'));
}
