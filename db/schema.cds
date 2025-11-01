namespace com.minhaempresa.errhub;

// Enum para status
type ErrorStatus : String enum {
  NEW = 'NEW';
  IN_ANALYSIS = 'IN_ANALYSIS';
  RETRYING = 'RETRYING';
  RETRY_FAILED = 'RETRY_FAILED';
  RESOLVED = 'RESOLVED';
  IGNORED = 'IGNORED';
}

type Priority : String enum {
  HIGH = 'HIGH';
  MEDIUM = 'MEDIUM';
  LOW = 'LOW';
}

// Categorias de erro
entity ErrorCategory {
  key code : String(50);
  description : String(200);
}

// Entidade principal de erros
entity ErrorEntry {
  key ID           : UUID;
  createdAt        : Timestamp @cds.on.insert: $now;
  updatedAt        : Timestamp @cds.on.update: $now;
  
  // Relacionamentos
  category         : Association to ErrorCategory;
  
  // Identificação da origem
  sourceSystem     : String(100);
  iflow            : String(200);
  endpoint         : String(500);
  
  // Detalhes do erro
  httpStatus       : Integer;
  errorType        : String(100);
  errorCode        : String(50);
  shortMessage     : String(2000);
  fullStackTrace   : LargeString;
  payloadPreview   : LargeString;
  payloadRef       : String(500);
  
  // Retry logic
  retryCount       : Integer default 0;
  maxRetries       : Integer default 3;
  lastTriedAt      : Timestamp;
  nextRetryAt      : Timestamp;
  
  // Status e workflow
  status           : ErrorStatus default 'NEW';
  priority         : Priority default 'MEDIUM';
  assignedTo       : String(100);
  resolution       : LargeString;
  resolvedAt       : Timestamp;
  
  // Audit
  createdBy        : String(100);
  modifiedBy       : String(100);
  
  // Relacionamento com histórico
  retries          : Composition of many RetryHistory on retries.errorEntry = $self;
}

// Histórico de tentativas
entity RetryHistory {
  key ID           : UUID;
  errorEntry       : Association to ErrorEntry;
  attemptNumber    : Integer;
  attemptedAt      : Timestamp @cds.on.insert: $now;
  outcome          : String(20); // SUCCESS | FAILED
  responseCode     : Integer;
  notes            : String(1000);
}