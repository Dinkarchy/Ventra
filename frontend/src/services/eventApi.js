import api from './api'

export async function fetchPublicEvents({ page = 1, limit = 12 } = {}) {
  const { data } = await api.get('/events', { params: { page, limit } })
  return data
}

export async function fetchPublicEventById(eventId) {
  const { data } = await api.get(`/events/${eventId}`)
  return data
}

export async function fetchPublicEventSeats(eventId) {
  const { data } = await api.get(`/events/${eventId}/seats`)
  return data
}

export async function fetchOrganizerEvents() {
  const { data } = await api.get('/events/mine')
  return data
}

export async function fetchOrganizerEventById(eventId) {
  const { data } = await api.get(`/events/mine/${eventId}`)
  return data
}

export async function createEvent(payload) {
  const { data } = await api.post('/events', payload)
  return data
}

export async function updateEvent(eventId, payload) {
  const { data } = await api.put(`/events/${eventId}`, payload)
  return data
}

export async function publishEvent(eventId) {
  const { data } = await api.patch(`/events/${eventId}/publish`)
  return data
}

export async function unpublishEvent(eventId) {
  const { data } = await api.patch(`/events/${eventId}/unpublish`)
  return data
}

export async function cancelEvent(eventId) {
  const { data } = await api.patch(`/events/${eventId}/cancel`)
  return data
}

export async function deleteEvent(eventId) {
  const { data } = await api.delete(`/events/${eventId}`)
  return data
}
