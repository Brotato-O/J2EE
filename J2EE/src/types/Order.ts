export interface OrderRequest {
    address: string;
    recipientProvince: string;
    recipientDistrict: string;
    recipientWard: string;
    paymentMethod?: "COD" | "VIETQR" | "VNPAY" | "MOMO";
}

export interface OrderItem {
    orderDetailId: number;
    productId: number;
    productName: string;
    colorName: string;
    sizeName: string;
    quantity: number;
    price: number;
    totalPrice: number;
}

export interface OrderResponse {
    orderId: number;
    customerId: number;
    customerName: string;
    orderDate: string;
    status: string;
    address: string;
    totalPrice: number;
    items: OrderItem[];
}

export interface Order {
    id: string;
    date: string;
    status: string;
    statusText: string;
    products: {
        product: {
            id: string;
            name: string;
            price: number;
            imageUrl: string;
            shortDescription: string;
            inStock: number;
        };
        quantity: number;
    }[];
    totalAmount: string;
}