export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  currency: string;
  monogram: string;
}

export interface CartLine {
  productId: string;
  quantity: number;
}
