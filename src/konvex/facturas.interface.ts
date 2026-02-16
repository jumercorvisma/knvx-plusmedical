export interface facturaProveedores {
sap: {
                  DocDate: string,
                  CardCode: string,
                  Comments: string,
                  DocCurrency: string,
                  FolioPrefixString: string,
                  FolioNumber: string,
                  Indicator: string,
                  FederalTaxID: string,
                  DocumentLines: 
                    {
                      ItemCode: string,
                      ItemDescription: string,
                      Quantity: string,
                      Price: string,
                      TaxCode: string,
                      WarehouseCode: string,
                      AccountCode: string,
                      CostingCode: string,
                      CostingCode2: string,
                      CostingCode3: string,
                      CostingCode4: string
                    }[]
                  ,
                  WithholdingTaxDataCollection?: [
                    {
                      WTCode: string
                    }
                  ]
                },
                supplier: {
                  id: string,
                  name: string
                },
                date: string,
                items: 
                  {
                    code: string,
                    quantity: string,
                    Value: string,
                    sap: {
                      AccountCode: string,
                      TaxCode: string,
                      ProjectCode?: string
                    }
                  }[]
                


}