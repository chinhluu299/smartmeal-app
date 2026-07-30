import React from "react";
import { StyleSheet } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { Theme } from "../resources/Colors";

const DropdownComponent = ({ data, value, setValue, placeholder = "Select item" }) => {
  return (
    <Dropdown
      style={styles.dropdown}
      placeholderStyle={styles.placeholderStyle}
      selectedTextStyle={styles.selectedTextStyle}
      inputSearchStyle={styles.inputSearchStyle}
      iconStyle={styles.iconStyle}
      data={data}
      search
      maxHeight={300}
      labelField="label"
      valueField="value"
      placeholder={placeholder}
      searchPlaceholder="Search..."
      value={value}
      onChange={(item) => setValue(item.value)}
    />
  );
};

export default DropdownComponent;

const styles = StyleSheet.create({
  dropdown: {
    marginTop: 5,
    marginBottom: 5,
    height: 50,
    borderBottomColor: Theme.border,
    borderBottomWidth: 0.5,
  },
  placeholderStyle: {
    fontSize: 14,
    color: Theme.muted,
  },
  selectedTextStyle: {
    fontSize: 14,
    color: Theme.text,
  },
  iconStyle: {
    width: 20,
    height: 20,
  },
  inputSearchStyle: {
    height: 40,
    fontSize: 14,
  },
});
