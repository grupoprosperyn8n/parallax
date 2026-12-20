/** US$ for a message: `US$ 2,50`, or three decimals under ten cents (an upscaled picture is US$ 0,004). */
export const usdText = (n: number) => `US$ ${n.toLocaleString("es-AR", { minimumFractionDigits: n < 0.1 ? 3 : 2, maximumFractionDigits: n < 0.1 ? 3 : 2 })}`;
