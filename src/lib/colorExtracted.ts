import axios from "axios";

export async function ColorExtracted(
  imageUrl: string | undefined,
  shop: string | undefined,
): Promise<string> {
  if (imageUrl === undefined || imageUrl === "") return "#171717";
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const res = await axios.post(`${baseUrl}/api/image-color`, {
    imageUrl,
    shop,
  });

  const data = res.data;
  return data.darkColor;
}
