
const ones = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight",
  "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
  "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];

const tens = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty",
  "Seventy", "Eighty", "Ninety",
];

const belowThousand = (num) => {
  let result = "";

  if (num >= 100) {
    result += ones[Math.floor(num / 100)] + " Hundred ";
    num %= 100;
  }

  if (num >= 20) {
    result += tens[Math.floor(num / 10)] + " ";
    num %= 10;
  }

  if (num > 0) {
    result += ones[num] + " ";
  }

  return result.trim();
};

export const numberToWords = (number) => {
  let num = Math.floor(Math.abs(Number(number) || 0));

  if (num === 0) return "Zero";

  const units = [
    { value: 10000000, label: "Crore" },
    { value: 100000, label: "Lakh" },
    { value: 1000, label: "Thousand" },
    { value: 1, label: "" },
  ];

  let result = "";

  units.forEach(({ value, label }) => {
    if (num >= value) {
      const part = Math.floor(num / value);
      result += belowThousand(part) + " ";

      if (label) result += label + " ";

      num %= value;
    }
  });

  return result.trim();
};

export const amountInWords = (amount) => {
  const value = Number(amount) || 0;
  const rupees = Math.floor(value);
  const paise = Math.round((value - rupees) * 100);

  let result = `INR ${numberToWords(rupees)} Rupees`;

  if (paise > 0) {
    result += ` and ${numberToWords(paise)} Paise`;
  }

  return result + " Only";
};

export const formatINR = (amount) => {
  return `Rs. ${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const toNumber = (value) => {
  return Number(
    String(value ?? "0").replace(/,/g, "")
  ) || 0;
};
