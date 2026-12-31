import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
import Logo from "../../../assets/NPLOGO.jpeg";
import moment from "moment";

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 25,
    paddingTop: 12,
    paddingBottom: 40,
    fontSize: 8,
    color: "#000",
    fontFamily: "Helvetica",
    backgroundColor: "#fff",
    display: "flex",
    flexDirection: "column",
  },
  contentArea: {
    flexGrow: 1,
  },
  topBar: { height: 3, backgroundColor: "#1a1a2e", marginBottom: 6 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingBottom: 6,
    borderBottom: "3.5 solid #1b365d",
    marginBottom: 8,
  },
  logoContainer: {
    width: 175,
    alignItems: "flex-start",
    justifyContent: "flex-end",
  },
  logo: { height: 72, width: 165 },
  headerRight: {
    flex: 1,
    alignItems: "flex-start",
    paddingLeft: 10,
  },
  headerWebsite: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#d05a28",
    marginBottom: 3,
    paddingLeft: 4,
  },
  addressBox: {
    width: "100%",
    borderTop: "1 solid #c49a6c",
    borderLeft: "1 solid #c49a6c",
    paddingTop: 3,
    paddingLeft: 6,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  officeCol: {
    flex: 1,
    paddingRight: 4,
  },
  headOfficeCol: {
    flex: 1.15,
    paddingLeft: 4,
  },
  officeTitle: {
    fontSize: 6.5,
    fontWeight: "bold",
    color: "#1a2b49",
    marginBottom: 2,
  },
  officeText: {
    fontSize: 8,
    color: "#000",
    lineHeight: 1.25,
  },
  emailRow: {
    flexDirection: "row",
    marginTop: 1,
  },
  emailLabel: {
    fontSize: 5.8,
    color: "#000",
  },
  emailList: {
    flexDirection: "column",
  },

  titleBand: {
    backgroundColor: "#1a1a2e",
    color: "#fff",
    textAlign: "center",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 2,
    paddingVertical: 4,
    marginBottom: 8,
  },

  docInfoSection: {
    flexDirection: "row",
    marginBottom: 8,
    gap: 15,
  },
  infoGrid: {
    flexDirection: "row",
    marginBottom: 15,
    gap: 20,
  },
  box: {
    flex: 1,
    border: "1 solid #eee",
    borderRadius: 4,
  },
  piDetailsBox: {
    width: 180,
    border: "1 solid #eee",
    borderRadius: 4,
  },
  sectionHeader: {
    backgroundColor: "#f8f9fa",
    borderBottom: "1 solid #eee",
    padding: "4 8",
    fontSize: 9,
    fontWeight: "bold",
    color: "#1a1a2e",
    textAlign: "center",
  },
  sectionBody: { padding: 8 },
  partyName: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#282828",
    marginBottom: 4,
  },
  partyAddr: { fontSize: 9, color: "#000", lineHeight: 1.4, marginBottom: 6 },
  labelValueRow: { flexDirection: "row", marginBottom: 2 },
  label: { width: 80, fontSize: 9, color: "#000" },
  value: { flex: 1, fontSize: 9, color: "#000", fontWeight: "bold" },

  table: {
    marginTop: 5,
    border: "1 solid #eee",
    borderRadius: 4,
    overflow: "hidden",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#1a1a2e",
    color: "#fff",
    fontSize: 7.5,
    fontWeight: "bold",
    alignItems: "stretch",
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #eee",
    alignItems: "stretch",
    minHeight: 25,
  },
  tableFooter: {
    flexDirection: "row",
    backgroundColor: "#1a1a2e",
    color: "#fff",
    fontWeight: "bold",
    alignItems: "stretch",
    minHeight: 20,
  },
  colSno: {
    width: 20,
    textAlign: "center",
    borderRight: "1 solid #eee",
    justifyContent: "center",
    paddingVertical: 4,
  },
  colDesc: {
    flex: 2.5,
    textAlign: "left",
    paddingLeft: 4,
    borderRight: "1 solid #eee",
    justifyContent: "center",
    paddingVertical: 4,
  },
  colItemGroup: {
    width: 70,
    textAlign: "left",
    paddingLeft: 4,
    borderRight: "1 solid #eee",
    justifyContent: "center",
    paddingVertical: 4,
  },
  colHSN: {
    width: 40,
    textAlign: "right",
    paddingRight: 2,
    borderRight: "1 solid #eee",
    justifyContent: "center",
    paddingVertical: 4,
  },
  colUOM: {
    width: 35,
    textAlign: "left",
    paddingLeft: 4,
    borderRight: "1 solid #eee",
    justifyContent: "center",
    paddingVertical: 4,
  },
  colQty: {
    width: 45,
    textAlign: "right",
    paddingRight: 4,
    borderRight: "1 solid #eee",
    justifyContent: "center",
    paddingVertical: 4,
  },
  colPrice: {
    width: 45,
    textAlign: "right",
    paddingRight: 4,
    borderRight: "1 solid #eee",
    justifyContent: "center",
    paddingVertical: 4,
  },
  colRemarks: {
    width: 80,
    textAlign: "left",
    paddingLeft: 4,
    justifyContent: "center",
    paddingVertical: 4,
  },

  headerCell: {
    textAlign: "center",
    fontWeight: "bold",
    color: "#fff",
    borderRight: "1 solid #333",
    paddingVertical: 6,
    justifyContent: "center",
    fontSize: 8,
  },

  footerGrid: {
    flexDirection: "row",
    marginTop: 15,
    marginBottom: 10,
    gap: 10,
  },
  footerCard: {
    flex: 1,
    border: "1 solid #eee",
    borderRadius: 4,
    overflow: "hidden",
  },
  summaryValue: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#1a1a2e",
  },

  totalRow: {
    flexDirection: "row",
    backgroundColor: "#f8f9fa",
    padding: "6 4",
    borderTop: "1 solid #eee",
    fontWeight: "bold",
  },

  notesSection: {
    marginTop: 20,
    flexDirection: "row",
    gap: 15,
  },
  noteBox: {
    flex: 1,
    border: "1 solid #eee",
    borderRadius: 4,
  },
  noteContent: { padding: 8, fontSize: 7.5, color: "#000", lineHeight: 1.4 },

  footer: {
    position: "absolute",
    bottom: 15,
    left: 20,
    right: 20,
    borderTop: "1 solid #eee",
    paddingTop: 10,
    textAlign: "center",
    fontSize: 7,
    color: "#000",
  },
});

const OrderEntryPrintFormat = ({
  data,
  customerDetails,
  branchData,
  styleItemList,
  styleMasterList,
  sizeList,
  uomList,
  gsmList,
  hsnList,
  itemGroupList,
}) => {
  if (!data) return null;

  const getName = (id, list) => {
    if (!id || !list) return "-";
    const item = list.find((i) => i.id === id);
    return item ? item.name : "-";
  };
  console.log(branchData, "datacheck");

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View style={styles.logoContainer}>
            <Image src={Logo} style={styles.logo} />
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerWebsite}>
              www.nationalprintingpress.net
            </Text>
            <View style={styles.addressBox}>
              <View style={styles.officeCol}>
                <Text style={styles.officeTitle}>OFFICE:</Text>
                <Text style={styles.officeText}>
                  9(1), Mariyamman Layout, 2nd Street,{"\n"}
                  Near Sivan Theatre, Kumarananthapuram,{"\n"}
                  Tirpur - 641602, Tamil Nadu, INDIA{"\n"}
                  Tel.: (+91-421) 497 9129
                </Text>
                <View style={styles.emailRow}>
                  <Text style={styles.emailLabel}>e-mail: </Text>
                  <View style={styles.emailList}>
                    <Text style={styles.officeText}>
                      tirupur@nationalprintingpress.net
                    </Text>
                    <Text style={styles.officeText}>
                      nationalent25@gmail.com
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.headOfficeCol}>
                <Text style={styles.officeTitle}>HEAD OFFICE:</Text>
                <Text style={styles.officeText}>
                  25/B, Satyam Industrial Estate,{"\n"}
                  Subhash Road, Jogeshwari (East),{"\n"}
                  Mumbai - 400 060, Maharashtra, INDIA{"\n"}
                  Tel. : (+91-22) 2824 0340 / 2839 3746
                </Text>
                <View style={styles.emailRow}>
                  <Text style={styles.emailLabel}>e-mail: </Text>
                  <View style={styles.emailList}>
                    <Text style={styles.officeText}>
                      admin@nationalprintingpress.net
                    </Text>
                    <Text style={styles.officeText}>natprnt@gmail.com</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.titleBand} fixed>
          ORDER ENTRY
        </Text>

        <View style={styles.docInfoSection} fixed>
          <View style={styles.piDetailsBox}>
            <Text style={styles.sectionHeader}>ORDER DETAILS</Text>
            <View style={styles.sectionBody}>
              <View style={styles.labelValueRow}>
                <Text style={styles.label}>Order No</Text>
                <Text style={styles.value}>: {data?.docId}</Text>
              </View>
              <View style={styles.labelValueRow}>
                <Text style={styles.label}>Order Date</Text>
                <Text style={styles.value}>
                  : {moment(data?.docDate).format("DD-MM-YYYY")}
                </Text>
              </View>
              <View style={styles.labelValueRow}>
                <Text style={styles.label}>Order Type</Text>
                <Text style={styles.value}>: {data?.orderType}</Text>
              </View>
              {data?.orderType === "AGAINST ENQUIRY" && (
                <View style={styles.labelValueRow}>
                  <Text style={styles.label}>Enquiry No</Text>
                  <Text style={styles.value}>
                    : {data?.enquiryDocId || data?.Enquiry?.docId || "-"}
                  </Text>
                </View>
              )}
              <View style={styles.labelValueRow}>
                <Text style={styles.label}>Production Type</Text>
                <Text style={styles.value}>: {data?.productionType}</Text>
              </View>
              <View style={styles.labelValueRow}>
                <Text style={styles.label}>Delivery Date</Text>
                <Text style={styles.value}>
                  :{" "}
                  {data?.deliveryDate
                    ? moment(data.deliveryDate).format("DD-MM-YYYY")
                    : "N/A"}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.box}>
            <Text style={styles.sectionHeader}>
              {data?.orderType == "ORDER" ||
              data?.orderType == "AGAINST ENQUIRY"
                ? "CUSTOMER DETAILS"
                : "BRANCH DETAILS"}
            </Text>
            {data?.orderType == "ORDER" ||
            data?.orderType == "AGAINST ENQUIRY" ? (
              <>
                {" "}
                <View style={styles.sectionBody}>
                  <Text style={styles.partyName}>
                    {customerDetails?.name || ""}
                  </Text>
                  <Text style={styles.partyAddr}>
                    {customerDetails?.address
                      ? customerDetails.address
                          .split(/[\r\n]+/)
                          .map((line) => line.trim().replace(/,\s*$/, ""))
                          .filter(Boolean)
                          .join(", ")
                      : ""}
                  </Text>
                  <View style={styles.labelValueRow}>
                    <Text style={styles.label}>GST No</Text>
                    <Text style={styles.value}>
                      : {customerDetails?.gstNo || ""}
                    </Text>
                  </View>
                  <View style={styles.labelValueRow}>
                    <Text style={styles.label}>Contact Person</Text>
                    <Text style={styles.value}>
                      : {customerDetails?.contactPersonName || ""}
                    </Text>
                  </View>
                  <View style={styles.labelValueRow}>
                    <Text style={styles.label}>Mobile No</Text>
                    <Text style={styles.value}>
                      : {customerDetails?.contactNumber || ""}
                    </Text>
                  </View>
                  <View style={styles.labelValueRow}>
                    <Text style={styles.label}>Email</Text>
                    <Text style={styles.value}>
                      : {customerDetails?.contactPersonEmail || ""}
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.sectionBody}>
                  <Text style={styles.partyName}>
                    {branchData?.branchName || ""}
                  </Text>
                  <Text style={styles.partyAddr}>
                    {branchData?.address
                      ? branchData?.address
                          .split(/[\r\n]+/)
                          .map((line) => line.trim().replace(/,\s*$/, ""))
                          .filter(Boolean)
                          .join(", ")
                      : ""}
                  </Text>

                  <View style={styles.labelValueRow}>
                    <Text style={styles.label}>Contact Person</Text>
                    <Text style={styles.value}>
                      : {branchData?.contactName || ""}
                    </Text>
                  </View>
                  <View style={styles.labelValueRow}>
                    <Text style={styles.label}>Mobile No</Text>
                    <Text style={styles.value}>
                      : {branchData?.contactMobile || ""}
                    </Text>
                  </View>
                  <View style={styles.labelValueRow}>
                    <Text style={styles.label}>Email</Text>
                    <Text style={styles.value}>
                      : {branchData?.contactEmail || ""}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>

        <View style={styles.contentArea}>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.colSno, styles.headerCell]}>S.No</Text>
              <Text style={[styles.colDesc, styles.headerCell]}>
                DESCRIPTION OF GOODS
              </Text>
              <Text style={[styles.colItemGroup, styles.headerCell]}>
                ITEM GROUP
              </Text>
              <Text style={[styles.colHSN, styles.headerCell]}>HSN</Text>
              <Text style={[styles.colUOM, styles.headerCell]}>UOM</Text>
              <Text style={[styles.colQty, styles.headerCell]}>QTY</Text>
              <Text style={[styles.colPrice, styles.headerCell]}>PRICE</Text>
              <Text style={[styles.colRemarks, styles.headerCell]}>
                REMARKS
              </Text>
            </View>
            {data?.orderItems?.map((item, index) => (
              <View key={index} wrap={false}>
                <View style={styles.tableRow}>
                  <View style={styles.colSno}>
                    <Text>{index + 1}</Text>
                  </View>
                  <View style={styles.colDesc}>
                    <Text
                      style={{
                        fontWeight: "bold",
                        color: "black",
                        fontSize: 8.5,
                      }}
                    >
                      {item.StyleItem?.name ||
                        getName(item.styleItemId, styleItemList)}
                    </Text>

                    {/* New Structure: Styles & Size/Barcode Breakup */}
                    {(() => {
                      const getStyleObj = (st) => {
                        if (st?.Style) return st.Style;
                        if (st?.styleId && styleMasterList) {
                          return styleMasterList.find(
                            (i) => String(i.id) === String(st.styleId),
                          );
                        }
                        return null;
                      };

                      const getSizeObj = (sb) => {
                        if (sb?.Size) return sb.Size;
                        if (sb?.sizeId && sizeList) {
                          return sizeList.find(
                            (i) => String(i.id) === String(sb.sizeId),
                          );
                        }
                        return null;
                      };

                      const styleItemsList = (
                        item.orderStyleItems || []
                      ).filter((st) => {
                        const styleObj = getStyleObj(st);
                        const hideStyleName = Boolean(
                          styleObj?.hidePrintFormat,
                        );
                        const hasBreakups = (st.sizeBreakup || []).some(
                          (sb) => (Number(sb.qty) || 0) > 0,
                        );

                        if (hideStyleName && !hasBreakups) return false;

                        return st.styleId || st.Style || hasBreakups;
                      });

                      if (styleItemsList.length > 0) {
                        return (
                          <View style={{ marginTop: 2 }}>
                            {styleItemsList.map((st, sIdx) => {
                              const styleObj = getStyleObj(st);
                              const hideStyleName = Boolean(
                                styleObj?.hidePrintFormat,
                              );
                              const styleName =
                                st.Style?.name ||
                                getName(st.styleId, styleMasterList) ||
                                `Style #${sIdx + 1}`;
                              const trackingType = st.trackingType || "Size";
                              const breakups = (st.sizeBreakup || []).filter(
                                (sb) => (Number(sb.qty) || 0) > 0,
                              );
                              const breakupText = breakups
                                .map((sb) => {
                                  const sizeObj = getSizeObj(sb);
                                  const hideSizeName = Boolean(
                                    sizeObj?.hidePrintFormat,
                                  );
                                  const size =
                                    sb.Size?.name ||
                                    getName(sb.sizeId, sizeList);
                                  const qty = Number(sb.qty);
                                  const range = sb.barcodeFrom
                                    ? sb.barcodeFrom === sb.barcodeTo
                                      ? `${sb.barcodeFrom}`
                                      : `${sb.barcodeFrom} - ${sb.barcodeTo}`
                                    : "";

                                  // If only Hide printformat is true for both style and size, hide the qty also
                                  const hideBoth =
                                    hideStyleName && hideSizeName;

                                  if (trackingType === "Barcode") {
                                    return `${range} / ${qty}`;
                                  }
                                  if (trackingType === "Size") {
                                    if (hideBoth) return "";
                                    return hideSizeName
                                      ? `${qty}`
                                      : `${size}/${qty}`;
                                  }
                                  if (trackingType === "Size + Barcode") {
                                    if (hideBoth) {
                                      return range ? `${range}` : "";
                                    }
                                    if (hideSizeName) {
                                      return range
                                        ? `${range} / ${qty}`
                                        : `${qty}`;
                                    }
                                    return `${size}${range ? ` (${range})` : ""}/${qty}`;
                                  }
                                  if (hideBoth) return "";
                                  return hideSizeName
                                    ? `${qty}`
                                    : `${size}/${qty}`;
                                })
                                .filter(Boolean)
                                .join("  |  ");

                              const isNoneType =
                                trackingType === "None" ||
                                trackingType === "NONE";

                              const headerText = hideStyleName
                                ? isNoneType
                                  ? ""
                                  : breakupText
                                    ? `• (${trackingType}):`
                                    : ""
                                : isNoneType
                                  ? `• ${styleName}:`
                                  : `• ${styleName} (${trackingType}):`;

                              if (!headerText && !breakupText) return null;

                              return (
                                <View
                                  key={sIdx}
                                  style={{ marginTop: sIdx > 0 ? 2 : 1 }}
                                >
                                  {headerText ? (
                                    <Text
                                      style={{
                                        fontSize: 7.5,
                                        fontWeight: "bold",
                                        color: "#1a1a2e",
                                      }}
                                    >
                                      {headerText}
                                    </Text>
                                  ) : null}
                                  {breakupText ? (
                                    <Text
                                      style={{
                                        fontSize: 7.5,
                                        color: "#000",
                                        paddingLeft: headerText ? 6 : 2,
                                      }}
                                    >
                                      {headerText
                                        ? breakupText
                                        : `• ${breakupText}`}
                                    </Text>
                                  ) : null}
                                </View>
                              );
                            })}
                          </View>
                        );
                      }

                      // Fallback for legacy orders with direct sizeBreakup on item
                      const legacyBreakup = (item.sizeBreakup || []).filter(
                        (sb) => (Number(sb.qty) || 0) > 0,
                      );
                      if (legacyBreakup.length > 0) {
                        const legacyStyleObj = getStyleObj(item);
                        const legacyHideStyle = Boolean(
                          legacyStyleObj?.hidePrintFormat,
                        );
                        const legacyBreakupText = legacyBreakup
                          .map((sb) => {
                            const sizeObj = getSizeObj(sb);
                            const hideSizeName = Boolean(
                              sizeObj?.hidePrintFormat,
                            );
                            const size =
                              sb.Size?.name || getName(sb.sizeId, sizeList);
                            const qty = Number(sb.qty);
                            const range = sb.barcodeFrom
                              ? sb.barcodeFrom === sb.barcodeTo
                                ? `${sb.barcodeFrom}`
                                : `${sb.barcodeFrom}-${sb.barcodeTo}`
                              : "";

                            const hideBoth = legacyHideStyle && hideSizeName;

                            if (item.trackingType === "Barcode")
                              return `${range}/${qty}`;
                            if (
                              item.trackingType === "Size Template" ||
                              item.trackingType === "Size"
                            ) {
                              if (hideBoth) return "";
                              return hideSizeName ? `${qty}` : `${size}/${qty}`;
                            }
                            if (
                              item.trackingType === "Size Template + Barcode" ||
                              item.trackingType === "Size + Barcode"
                            ) {
                              if (hideBoth) {
                                return range ? `${range}` : "";
                              }
                              if (hideSizeName) {
                                return range ? `${range}/${qty}` : `${qty}`;
                              }
                              return `${size}${range ? ` (${range})` : ""}/${qty}`;
                            }
                            if (hideBoth) return "";
                            return hideSizeName ? `${qty}` : `${size}/${qty}`;
                          })
                          .filter(Boolean)
                          .join("  |  ");

                        if (!legacyBreakupText) return null;

                        return (
                          <View style={{ marginTop: 2 }}>
                            <Text style={{ fontSize: 7.5, color: "#000" }}>
                              {legacyBreakupText}
                            </Text>
                          </View>
                        );
                      }

                      return null;
                    })()}
                  </View>
                  <View style={styles.colItemGroup}>
                    <Text>{getName(item.itemGroupId, itemGroupList)}</Text>
                  </View>
                  <View style={styles.colHSN}>
                    <Text>{getName(item.hsnId, hsnList)}</Text>
                  </View>
                  <View style={styles.colUOM}>
                    <Text>{getName(item.uomId, uomList)}</Text>
                  </View>
                  <View style={styles.colQty}>
                    <Text>{Number(item.orderQty || 0)}</Text>
                  </View>
                  <View style={styles.colPrice}>
                    <Text>{Number(item.price || 0).toFixed(2)}</Text>
                  </View>
                  <View style={styles.colRemarks}>
                    <Text>{item.remarks || ""}</Text>
                  </View>
                </View>
              </View>
            ))}
            <View style={styles.tableFooter}>
              <View
                style={[
                  styles.colSno,
                  styles.colDesc,
                  styles.colItemGroup,
                  styles.colHSN,
                  styles.colUOM,
                  {
                    width: "auto",
                    flex: 1,
                    textAlign: "right",
                    paddingRight: 10,
                    borderRight: "none",
                  },
                ]}
              >
                <Text>TOTAL QTY</Text>
              </View>
              <View style={[styles.colQty, { borderRight: "none" }]}>
                <Text>
                  {data?.orderItems?.reduce(
                    (sum, item) => sum + (Number(item.orderQty) || 0),
                    0,
                  )}
                </Text>
              </View>
              <View style={[styles.colPrice, { borderRight: "none" }]} />
              <View style={[styles.colRemarks, { borderRight: "none" }]} />
            </View>
          </View>
        </View>

        <View style={[styles.footerGrid, { marginTop: "auto" }]}>
          <View style={styles.footerCard}>
            <Text style={styles.sectionHeader}>REMARKS</Text>
            <View style={styles.sectionBody}>
              <Text style={{ fontSize: 7, color: "#000", lineHeight: 1.4 }}>
                {data?.remarks || ""}
              </Text>
            </View>
          </View>
          <View style={styles.footerCard}>
            <Text style={styles.sectionHeader}>ORDER SUMMARY</Text>
            <View style={styles.sectionBody}>
              <View style={[styles.labelValueRow, { marginBottom: 6 }]}>
                <Text style={[styles.label, { width: 50 }]}>Total Items</Text>
                <Text style={styles.summaryValue}>
                  :{" "}
                  {data?.orderItems?.filter((item) => item.styleItemId)
                    ?.length || 0}
                </Text>
              </View>
              <View style={styles.labelValueRow}>
                <Text style={[styles.label, { width: 50 }]}>Total Qty</Text>
                <Text style={styles.summaryValue}>
                  :{" "}
                  {data?.orderItems?.reduce(
                    (sum, item) => sum + (Number(item.orderQty) || 0),
                    0,
                  )}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} of ${totalPages} | Generated on ${moment().format("DD-MM-YYYY HH:mm")} | National Enterprises`
          }
        />
      </Page>
    </Document>
  );
};

export default OrderEntryPrintFormat;
