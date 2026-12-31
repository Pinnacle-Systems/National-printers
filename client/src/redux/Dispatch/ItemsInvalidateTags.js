import StyleItemMasterApi from "../services/StyleItemMasterService";
import SizeMasterApi from "../services/SizemasterService";
import ColorMasterApi from "../services/ColorMasterService";
import GsmMasterApi from "../services/GsmMasterService";
import StyleMasterApi from "../services/StyleMasterService";
import partyMasterApi from "../services/PartyMasterService";
import ItemGroupMasterApi from "../services/ItemGroupMasterService";
import HsnMasterApi from "../services/HsnMasterServices";
import UnitOfMeasurementMasterApi from "../uniformService/UnitOfMeasurementServices";
import EnquiryApi from "../uniformService/EnquiryService";
import store from "../store";

export const invalidateItems = () => {
  store.dispatch(StyleItemMasterApi.util.invalidateTags(["StyleItemMaster"]));
  store.dispatch(StyleMasterApi.util.invalidateTags(["StyleMaster"]));
  store.dispatch(SizeMasterApi.util.invalidateTags(["SizeMaster"]));
  store.dispatch(ColorMasterApi.util.invalidateTags(["ColorMaster"]));
  store.dispatch(GsmMasterApi.util.invalidateTags(["GsmMaster"]));
  store.dispatch(partyMasterApi.util.invalidateTags(["Party"]));
  store.dispatch(ItemGroupMasterApi.util.invalidateTags(["ItemGroupMaster"]));
  store.dispatch(HsnMasterApi.util.invalidateTags(["HsnMaster"]));
  store.dispatch(EnquiryApi.util.invalidateTags(["enquiry"]));
  store.dispatch(
    UnitOfMeasurementMasterApi.util.invalidateTags(["UnitOfMeasurementMaster"]),
  );
};
