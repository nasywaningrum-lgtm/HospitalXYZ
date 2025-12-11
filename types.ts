export enum AgentType {
  COORDINATOR = 'Hospital System Coordinator',
  PATIENT_MGMT = 'Patient Management Subagent',
  SCHEDULER = 'Appointment Scheduler Subagent',
  MEDICAL_RECORDS = 'Medical Records Subagent',
  BILLING = 'Billing And Insurance Subagent'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  sender: AgentType | 'User';
  timestamp: Date;
  toolCall?: {
    functionName: string;
    args: Record<string, any>;
    result?: any;
  };
}

export interface Patient {
  id: string;
  name: string;
  dob: string;
  contact: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctor: string;
  dateTime: string;
  status: 'scheduled' | 'cancelled' | 'completed';
}

export interface MedicalRecord {
  patientId: string;
  summary: string;
  lastUpdated: string;
}

export interface BillingRecord {
  patientId: string;
  balance: number;
  status: 'paid' | 'pending' | 'overdue';
}