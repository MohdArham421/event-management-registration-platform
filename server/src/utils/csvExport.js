function escapeCsvCell(value) {
  let str = '';
  if (Array.isArray(value)) {
    str = value.join('; ');
  } else if (value !== null && value !== undefined) {
    str = String(value);
  }

  // Mitigate spreadsheet formula injection when opened in Excel
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildParticipantsCsv(registrations = [], formFields = []) {
  const fixedHeaders = [
    'Registration ID',
    'Participant Name',
    'Email',
    'Phone',
    'Ticket Category',
    'Checked In',
    'Registered At',
  ];

  const dynamicHeaders = formFields.map((f) => f.label);
  const headers = [...fixedHeaders, ...dynamicHeaders];

  const rows = registrations.map((reg) => {
    const responseMap = new Map((reg.responses || []).map((r) => [r.fieldId, r.value]));

    const fixedValues = [
      reg.registrationId,
      reg.participantName,
      reg.participantEmail,
      reg.participantPhone,
      reg.ticketCategoryName,
      reg.checkedIn ? 'Yes' : 'No',
      new Date(reg.createdAt).toISOString(),
    ];

    const dynamicValues = formFields.map((field) => responseMap.get(field.id) ?? '');

    return [...fixedValues, ...dynamicValues].map(escapeCsvCell).join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

