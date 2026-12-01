export const subjects = [
  {
    id: 1,
    name: "Toán Học",
    icon: "📐",
    description: "Chinh phục tư duy logic",
    color: "subject-blue",
  },
  {
    id: 2,
    name: "Hóa Học",
    icon: "🧪",
    description: "Khám phá phản ứng hóa học",
    color: "subject-orange",
  },
  {
    id: 3,
    name: "Tiếng Anh",
    icon: "🌍",
    description: "Phát triển kỹ năng ngoại ngữ",
    color: "subject-green",
  },
  {
    id: 4,
    name: "Vật Lí",
    icon: "⚛️",
    description: "Khám phá các quy luật vật lí",
    color: "subject-blue",
  },
];

export function isAvailableSubject(subject) {
  const normalized = subject
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim()
    .toLowerCase();

  return normalized !== "vat ly";
}
