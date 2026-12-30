import api from './api'

export async function registerForEvent(eventId, payload) {
  const { data } = await api.post(`/events/${eventId}/register`, payload)
  return data
}

export async function fetchRegistrationById(registrationId, accessToken) {
  const { data } = await api.get(`/registrations/${registrationId}`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  })
  return data
}

export async function cancelRegistrationByToken(token) {
  const { data } = await api.post('/registrations/cancel', { token })
  return data
}

export async function fetchEventRegistrations(eventId, { page = 1, limit = 10, status = 'all' } = {}) {
  const { data } = await api.get(`/events/${eventId}/registrations`, {
    params: { page, limit, status },
  })
  return data
}

export async function exportEventRegistrationsCsv(eventId) {
  const response = await api.get(`/events/${eventId}/registrations/export`, {
    responseType: 'blob',
  })
  return response.data
}
