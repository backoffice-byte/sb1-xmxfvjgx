import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface ProductContextType {
  selectedProduct: string;
  setSelectedProduct: (product: string) => void;
  availableProducts: string[];
  loading: boolean;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export function ProductProvider({ children }: { children: ReactNode }) {
  const [selectedProduct, setSelectedProduct] = useState<string>('all');
  const [availableProducts, setAvailableProducts] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const { data: pipelines, error } = await supabase
        .from('bitrix_pipelines')
        .select('name')
        .eq('is_active', true)
        .order('sort', { ascending: true });

      if (error) throw error;

      const products = pipelines ? pipelines.map((p) => p.name) : [];
      setAvailableProducts(products);

      if (pipelines && pipelines.length === 0) {
        const { data: consultantProducts } = await supabase
          .from('consultants')
          .select('product')
          .not('product', 'is', null);

        if (consultantProducts) {
          const fallbackProducts = Array.from(
            new Set(consultantProducts.map((item) => item.product).filter(Boolean))
          ).sort() as string[];
          setAvailableProducts(fallbackProducts);
        }
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProductContext.Provider
      value={{
        selectedProduct,
        setSelectedProduct,
        availableProducts,
        loading,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
}

export function useProduct() {
  const context = useContext(ProductContext);
  if (context === undefined) {
    throw new Error('useProduct must be used within a ProductProvider');
  }
  return context;
}
