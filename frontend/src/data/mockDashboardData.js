// MOCK DATA ONLY. Nothing here comes from a backend.
// Shapes mirror the future API: events + registrations (one registration = one
// attendee, one email, 1 to 5 seats). Venue is fixed: rows A-J x 12 seats = 120.

export const mockEvents = [
  { id: 1, title: 'The Creative Summit', category: 'Design', date: '2027-01-18', time: '10:00 AM', location: 'New Delhi, India', status: 'published', capacity: 120 },
  { id: 2, title: 'Beyond The Code', category: 'Technology', date: '2027-01-24', time: '9:30 AM', location: 'Bengaluru, India', status: 'published', capacity: 120 },
  { id: 3, title: 'The Sound Collective', category: 'Music', date: '2027-02-02', time: '7:00 PM', location: 'Mumbai, India', status: 'published', capacity: 120 },
  { id: 4, title: 'Founders Breakfast', category: 'Business', date: '2027-03-12', time: '8:30 AM', location: 'Pune, India', status: 'draft', capacity: 120 },
  { id: 5, title: 'Winter Design Meetup', category: 'Design', date: '2026-12-05', time: '6:00 PM', location: 'Gurugram, India', status: 'published', capacity: 120 },
]

const reg = (id, eventId, name, seats, registeredAt, status = 'confirmed') => ({
  id,
  eventId,
  name,
  email: `${name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@example.com`,
  seats,
  registeredAt,
  status,
})

export const mockRegistrations = [
  reg(101, 1, 'Aarav Mehta', ['A5', 'A6'], '2026-12-02T09:14:00Z'),
  reg(102, 1, 'Isha Kapoor', ['B3'], '2026-12-03T14:40:00Z'),
  reg(103, 1, 'Rohan Verma', ['C7', 'C8', 'C9'], '2026-12-04T11:05:00Z'),
  reg(104, 1, 'Neha Sharma', ['D1', 'D2'], '2026-12-06T16:22:00Z'),
  reg(105, 1, 'Kabir Singh', ['E10'], '2026-12-08T08:51:00Z'),
  reg(106, 1, 'Ananya Rao', ['F4', 'F5', 'F6', 'F7', 'F8'], '2026-12-09T19:03:00Z'),
  reg(107, 1, 'Vikram Nair', ['J1'], '2026-12-12T10:30:00Z'),
  reg(108, 1, 'Meera Iyer', ['G2', 'G3'], '2026-12-15T13:12:00Z'),
  reg(109, 1, 'Dev Malhotra', ['H6', 'H7'], '2026-12-05T12:00:00Z', 'cancelled'),

  reg(201, 2, 'Sanjana Reddy', ['C3', 'C4'], '2026-12-01T10:20:00Z'),
  reg(202, 2, 'Arjun Pillai', ['A1'], '2026-12-03T17:45:00Z'),
  reg(203, 2, 'Tara Menon', ['D6', 'D7', 'D8'], '2026-12-07T09:09:00Z'),
  reg(204, 2, 'Harsh Gupta', ['E1'], '2026-12-10T21:30:00Z'),
  reg(205, 2, 'Priya Nambiar', ['B10', 'B11'], '2026-12-14T12:15:00Z'),
  reg(206, 2, 'Imran Qureshi', ['H12'], '2026-12-18T08:00:00Z'),

  reg(301, 3, 'Kavya Joshi', ['A8', 'A9', 'A10'], '2026-12-02T18:10:00Z'),
  reg(302, 3, 'Samar Khan', ['C1', 'C2'], '2026-12-04T15:25:00Z'),
  reg(303, 3, 'Lila Das', ['F11'], '2026-12-08T20:40:00Z'),
  reg(304, 3, 'Nikhil Bose', ['I5', 'I6'], '2026-12-11T11:55:00Z'),
  reg(305, 3, 'Zoya Ali', ['J12'], '2026-12-16T09:35:00Z'),
  // Name with a comma and quotes, to test CSV escaping
  reg(306, 3, 'Sam "Sammy" O\'Neil, Jr.', ['G6'], '2026-12-19T14:05:00Z'),
  reg(307, 3, 'Rhea Sen', ['E5'], '2026-12-09T10:10:00Z', 'cancelled'),

  reg(501, 5, 'Mihir Shah', ['B1', 'B2'], '2026-11-20T10:00:00Z'),
  reg(502, 5, 'Aditi Bhatt', ['C5'], '2026-11-22T13:30:00Z'),
  reg(503, 5, 'Yash Kulkarni', ['D9', 'D10', 'D11'], '2026-11-25T16:45:00Z'),
  reg(504, 5, 'Sneha Pawar', ['H3'], '2026-11-28T19:20:00Z'),
]