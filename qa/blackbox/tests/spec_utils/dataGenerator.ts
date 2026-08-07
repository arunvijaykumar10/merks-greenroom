import * as crypto from "node:crypto";

const INVALID_SSNS = new Set([
  "123456789",
  "987654321",
  ...Array.from({ length: 9 }, (_, i) => String(i + 1).repeat(9)),
]);

export type SSNValidationStatus = "pending" | "validated" | "invalid";

type ValidationResult = { status: SSNValidationStatus; isValid: boolean };

const invalid: ValidationResult = { status: "invalid", isValid: false };
const valid: ValidationResult = { status: "validated", isValid: true };

function parseDigits(value: string): string | null {
  const digits = value.replaceAll(/\D/g, "");
  return digits.length === 9 ? digits : null;
}

export function validateSSN(ssn: string): ValidationResult {
  const s = parseDigits(ssn);
  if (!s) return invalid;
  const isValid =
    !s.startsWith("9") &&
    s.slice(0, 3) !== "000" &&
    s.slice(0, 3) !== "666" &&
    s.slice(3, 5) !== "00" &&
    s.slice(5, 9) !== "0000" &&
    !INVALID_SSNS.has(s);
  return isValid ? valid : invalid;
}

export function validateITIN(itin: string): ValidationResult {
  const s = parseDigits(itin);
  if (!s || s[0] !== "9") return invalid;
  const mid = Number.parseInt(s.slice(3, 5), 10);
  const isValid =
    (mid >= 50 && mid <= 65) ||
    (mid >= 70 && mid <= 88) ||
    (mid >= 90 && mid <= 92) ||
    (mid >= 94 && mid <= 99);
  return isValid ? valid : invalid;
}

export const validateVendorSSN = validateITIN;

export function validateContractorTaxId(id: string): ValidationResult {
  const result = validateSSN(id);
  return result.isValid ? result : validateITIN(id);
}

const INVALID_SSN_MAP: Record<string, string> = {
  starts_with_9: "912-34-5678",
  starts_with_666: "666-12-3456",
  starts_with_000: "000-12-3456",
  middle_00: "123-00-4567",
  last_0000: "123-45-0000",
  repeated_digits: "111-11-1111",
  sequential: "123-45-6789",
};

export function generateInvalidSSN(type: string): string {
  return INVALID_SSN_MAP[type] || "000-00-0000";
}

export interface EmployeeData {
  firstName: string;
  lastName: string;
  email: string;
  ssn: string;
  phone: string;
  bankName: string;
  accountNumber: string;
}

export interface CompanyData {
  entityName: string;
  fein: string;
  phone: string;
  checkNumber: string;
  accountNumber: string;
}

export interface AgentData {
  agencyName: string;
  email: string;
  rehearsalFee: string;
  performanceFee: string;
  bankName: string;
  accountHolder: string;
  routingNumber: string;
  accountNumber: string;
  firstName: string;
  lastName: string;
  ein: string;
}

export interface VendorData {
  entityName: string;
  email: string;
  firstName: string;
  lastName: string;
  ein: string;
  ssn: string;
  phone: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface LoanOutData {
  entityName: string;
  email: string;
  firstName: string;
  lastName: string;
  ein: string;
  phone: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface ContractorData {
  entityName: string;
  email: string;
  firstName: string;
  lastName: string;
  ein: string;
  ssn: string;
  phone: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  tradeName: string;
  exemptPayeeCode: string;
  fatcaExemption: string;
}

export class DataGenerator {
  public getSecureRandom(): number {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] / (0xffffffff + 1);
  }

  private generateDigits(length: number): string {
    return Array.from({ length }, () =>
      Math.floor(this.getSecureRandom() * 10),
    ).join("");
  }

  private generateAccountNumber(length: number): string {
    const firstDigit = Math.floor(this.getSecureRandom() * 9) + 1;
    const remainingDigits = Array.from({ length: length - 1 }, () =>
      Math.floor(this.getSecureRandom() * 10),
    ).join("");
    return firstDigit + remainingDigits;
  }

  private generateRandomNumber(min: number, max: number): number {
    return Math.floor(this.getSecureRandom() * (max - min + 1)) + min;
  }

  private generateFirstName(): string {
    const firstNames = [
      "Jane",
      "Sarah",
      "Emily",
      "Jessica",
      "Ashley",
      "Amanda",
      "Melissa",
      "Jennifer",
      "Stephanie",
      "Nicole",
      "Emma",
      "Olivia",
      "Sophia",
      "Isabella",
      "Mia",
      "Charlotte",
      "Amelia",
      "Harper",
      "Evelyn",
      "Abigail",
    ];
    return firstNames[Math.floor(this.getSecureRandom() * firstNames.length)];
  }

  private generateLastName(): string {
    const lastNames = [
      "Smith",
      "Johnson",
      "Williams",
      "Brown",
      "Jones",
      "Garcia",
      "Miller",
      "Davis",
      "Rodriguez",
      "Martinez",
      "Hernandez",
      "Lopez",
      "Gonzalez",
      "Wilson",
      "Anderson",
      "Thomas",
      "Taylor",
      "Moore",
      "Jackson",
      "Martin",
    ];
    return lastNames[Math.floor(this.getSecureRandom() * lastNames.length)];
  }

  private generateCompanyName(): string {
    const firstName = [
      "Strategic",
      "Digital",
      "Modern",
      "Creative",
      "Rapid",
      "Stellar",
      "Quantum",
      "Alpha",
      "Superior",
      "Visionary",
    ];
    const lastName = [
      "Dynamics",
      "Partners",
      "Networks",
      "Studios",
      "Holdings",
      "Consulting",
      "Services",
      "Technologies",
      "Resources",
      "Innovations",
    ];
    const firstNames =
      firstName[Math.floor(this.getSecureRandom() * firstName.length)];
    const lastNames =
      lastName[Math.floor(this.getSecureRandom() * lastName.length)];
    const timestamp = Date.now();
    const uniqueId = (timestamp % 100).toString().padStart(2, "0");
    return `${firstNames} ${lastNames} ${uniqueId}`;
  }

  private generateBankName(): string {
    const types = ["Bank", "Credit Union", "Financial", "Trust", "Savings"];
    const names = [
      "First",
      "National",
      "United",
      "Central",
      "Capital",
      "Premier",
      "Community",
      "Regional",
    ];
    const name = names[Math.floor(this.getSecureRandom() * names.length)];
    const type = types[Math.floor(this.getSecureRandom() * types.length)];
    return `${name} ${type}`;
  }

  generateEmployeeData(): EmployeeData {
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();
    const timestamp = Date.now() % 1000;

    return {
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${timestamp}@gmail.com`,
      ssn: this.generateEmployeeSSN(),
      phone: `(${this.generateDigits(3)}) ${this.generateDigits(3)}-${this.generateDigits(4)}`,
      bankName: this.generateBankName(),
      accountNumber: this.generateAccountNumber(12),
    };
  }

  generateCompanyData(): CompanyData {
    const companyName = this.generateCompanyName();

    return {
      entityName: `${companyName} Company LLC`,
      fein: `${this.generateDigits(2)}-${this.generateDigits(7)}`,
      phone: `(${this.generateDigits(3)}) ${this.generateDigits(3)}-${this.generateDigits(4)}`,
      checkNumber: this.generateDigits(6),
      accountNumber: this.generateAccountNumber(17),
    };
  }

  private generateBaseAgentData(type: "Agent" | "Management"): AgentData {
    const companyName = this.generateCompanyName();
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();
    const timestamp = Date.now() % 1000;

    return {
      agencyName: `${companyName} Talent Group`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${timestamp}@agent.com`,
      rehearsalFee: this.generateRandomNumber(1, 9).toString(),
      performanceFee: this.generateRandomNumber(1, 9).toString(),
      bankName: this.generateBankName(),
      accountHolder: `${companyName} ${type}`,
      routingNumber: this.generateDigits(9),
      accountNumber: this.generateAccountNumber(15),
      firstName,
      lastName,
      ein: `${this.generateDigits(2)}-${this.generateDigits(7)}`,
    };
  }

  generateAgentData(): AgentData {
    return this.generateBaseAgentData("Agent");
  }

  generateManagerData(): AgentData {
    const companyName = this.generateCompanyName();
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();
    const timestamp = Date.now() % 1000;

    return {
      agencyName: `${companyName} Management`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${timestamp}@manager.com`,
      rehearsalFee: this.generateRandomNumber(1, 9).toString(),
      performanceFee: this.generateRandomNumber(1, 9).toString(),
      bankName: this.generateBankName(),
      accountHolder: `${companyName} Management`,
      routingNumber: this.generateDigits(9),
      accountNumber: this.generateAccountNumber(15),
      firstName,
      lastName,
      ein: `${this.generateDigits(2)}-${this.generateDigits(7)}`,
    };
  }

  generateNewFirstName(): string {
    return this.generateFirstName();
  }

  generateNewLastName(): string {
    return this.generateLastName();
  }

  generateNewEmail(): string {
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();
    const timestamp = Date.now() % 1000;
    return `${firstName.toLowerCase()}.${lastName.toLowerCase()}${timestamp}@example.com`;
  }

  generateEmployeeSSN(): string {
    const area =
      this.getSecureRandom() < 0.5
        ? this.generateRandomNumber(1, 665)
        : this.generateRandomNumber(667, 899);
    const group = this.generateRandomNumber(1, 99);
    const serial = this.generateRandomNumber(1, 9999);
    return `${area.toString().padStart(3, "0")}-${group.toString().padStart(2, "0")}-${serial.toString().padStart(4, "0")}`;
  }

  generateValidITIN(): string {
    const ranges = [
      [50, 65],
      [70, 88],
      [90, 92],
      [94, 99],
    ];
    const [min, max] =
      ranges[Math.floor(this.getSecureRandom() * ranges.length)];
    const area = this.generateRandomNumber(0, 99);
    const group = this.generateRandomNumber(min, max);
    const serial = this.generateRandomNumber(1, 9999);
    return `9${area.toString().padStart(2, "0")}-${group.toString().padStart(2, "0")}-${serial.toString().padStart(4, "0")}`;
  }

  generateContractorSSN(): string {
    return this.getSecureRandom() < 0.5
      ? this.generateEmployeeSSN()
      : this.generateValidITIN();
  }

  generateVendorData(): VendorData {
    const companyName = this.generateCompanyName();
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();
    const timestamp = Date.now() % 1000;

    return {
      entityName: `${companyName} Vendor LLC`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${timestamp}@vendor.com`,
      firstName,
      lastName,
      ein: `${this.generateDigits(2)}-${this.generateDigits(7)}`,
      ssn: this.generateValidITIN(),
      phone: `(${this.generateDigits(3)}) ${this.generateDigits(3)}-${this.generateDigits(4)}`,
      bankName: this.generateBankName(),
      accountNumber: this.generateAccountNumber(12),
      accountHolder: `${firstName} ${lastName}`,
    };
  }

  generateLoanOutData(): LoanOutData {
    const companyName = this.generateCompanyName();
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();
    const timestamp = Date.now() % 1000;

    return {
      entityName: `${companyName} LoanOut Inc`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${timestamp}@loanout.com`,
      firstName,
      lastName,
      ein: `${this.generateDigits(2)}-${this.generateDigits(7)}`,
      phone: `(${this.generateDigits(3)}) ${this.generateDigits(3)}-${this.generateDigits(4)}`,
      bankName: this.generateBankName(),
      accountNumber: this.generateAccountNumber(12),
      accountHolder: `${firstName} ${lastName}`,
    };
  }

  generateContractorData(): ContractorData {
    const companyName = this.generateCompanyName();
    const firstName = this.generateFirstName();
    const lastName = this.generateLastName();
    const timestamp = Date.now() % 1000;

    return {
      entityName: `${companyName} Contractor LLC`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${timestamp}@contractor.com`,
      firstName,
      lastName,
      ein: `${this.generateDigits(2)}-${this.generateDigits(7)}`,
      ssn: this.generateValidITIN(),
      phone: `(${this.generateDigits(3)}) ${this.generateDigits(3)}-${this.generateDigits(4)}`,
      bankName: this.generateBankName(),
      accountNumber: this.generateAccountNumber(12),
      accountHolder: `${firstName} ${lastName}`,
      tradeName: `${companyName} DBA`,
      exemptPayeeCode: this.generateDigits(2),
      fatcaExemption: this.generateDigits(2),
    };
  }
}
