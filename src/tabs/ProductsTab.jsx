import { StockPageSharing } from "./products/StockPageSharing.jsx";
import { ProductsCatalogSection } from "./products/ProductsCatalogSection.jsx";
import { SuppliesSection } from "./products/SuppliesSection.jsx";

// Вкладка «Товари»: дві сторінки — каталог і матеріали (кожна сама вирішує, коли показуватись за
// showSuppliesPage). Розмітка — у src/tabs/products/*,
// стан і обробники — у domains/useProductsDomain (+ спільне з Dashboard) і приходять пропсами.
export function ProductsTab(props) {
  const { t } = props;
  return (
    <>
      <p className="page-sub">{t("Вкажи собівартість — маржа рахується автоматично")}</p>

      {!props.isMember && props.productFilter !== "supplies" && (
        <StockPageSharing key={props.business?.id} t={t} />
      )}

      <ProductsCatalogSection {...props} />

      <SuppliesSection {...props} />
    </>
  );
}
