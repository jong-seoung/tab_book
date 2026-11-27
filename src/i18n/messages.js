export const messages = {
  ko: {
    // 공통
    confirm: "확인",
    cancel: "취소",
    loading: "로딩 중...",

    // 활성화 카테고리
    activeCategory: "활성화 카테고리",
    saveCurrentTab: "현재 탭 저장",
    saveAllTabs: "전체 탭 저장",

    // 카테고리
    categoryList: "카테고리 목록",
    newCategoryPlaceholder: "새 카테고리 이름",
    add: "추가",
    openAll: "전체 열기",
    deleteAll: "전체 삭제",
    rename: "이름 변경",
    delete: "삭제",
    deleteAllConfirm: '"{category}"의 모든 링크를<br>휴지통으로 옮깁니다.',
    renamePrompt: '"{category}"의 새 이름을 입력하세요.',
    deleteCategoryPrompt:
      '"{category}" 카테고리를 삭제하려면 이름을 정확히 입력하세요.<br><small>저장된 링크는 휴지통으로 이동합니다.</small>',
    deleteWrongInput: "이름이 일치하지 않습니다. 다시 입력해주세요.",
    cannotDeleteLastCategory: "카테고리가 1개일 때는 삭제할 수 없습니다.",

    // 휴지통
    trash: "휴지통",
    emptyTrash: "비우기",
    emptyTrashConfirm: "휴지통을 비웁니다.<br>복원이 불가능합니다.",
    trashEmpty: "휴지통이 비었습니다.",

    // URL
    noSavedUrls: "저장된 URL 없음",
    restore: "복구",

    // 알림 (background)
    saveComplete: "저장 완료",
    savedToCategory: "{category} 카테고리에 저장되었습니다.",
    savedTabsToCategory: "{count}개의 탭이 {category}에 저장되었습니다.",


    // 툴팁
    goToGuide: "상세 가이드로 이동",
    goToShortcuts: "단축키 변경",
    option: "옵션",

    // URL 편집
    editTitle: "이름",
    editUrl: "URL",

    // Dark Mode
    darkMode: "다크 모드",

    // Open All (단축키)
    openAllShortcut: "전체 열기",
    openAllTooltip_1: "열 카테고리를 선택하세요.",
    openAllTooltip_2: "선택한 카테고리의 모든 링크가 열립니다.",
    openAllComplete: "링크 열기 완료",
    openedTabsCount: "{count}개의 링크를 열었습니다.",

    // Quick Save
    quickSave: "빠른 저장",
    selectCategory: "카테고리 선택",
    quickSaveTooltip_1: "저장될 카테고리를 선택해주세요.",
    quickSaveTooltip_2: "설정에서 '빠른 저장'을 켜면 활성화 카테고리에 바로 저장됩니다.",

    // 카테고리 이름 표시용
    defaultCategory: "기본",
    trashCategory: "휴지통",

    // 추가 메시지
    addCategory: "카테고리 추가",
    edit: "수정",
    deletePermanently: "영구 삭제",
    categorySettings: "카테고리 설정",
    settings: "설정",
    quickSaveDesc: "단축키로 저장할 때 카테고리 선택 없이 활성화 카테고리에 바로 저장",
    categoryExists: "이미 있는 카테고리 이름입니다.",
    invalidCategoryName: "사용할 수 없는 이름입니다.",
    alreadySaved: "이미 저장된 탭입니다.",
    nothingToSave: "저장할 수 있는 탭이 없습니다. (빈 새 탭 등)",
    noUrlsToOpen: "열 수 있는 링크가 없습니다.",
    pickerTabsCount: "{count}개의 탭을 저장할 카테고리를 선택해주세요.",
    saveFailed: "저장 실패",
    storageFull: "저장 공간이 부족해 저장하지 못했습니다.<br><small>한 카테고리에 링크가 너무 많거나 전체 용량(약 100KB)을 넘었습니다. 휴지통을 비우거나 링크를 다른 카테고리로 나눠주세요.</small>",
  },

  en: {
    // 공통
    confirm: "OK",
    cancel: "Cancel",
    loading: "Loading...",

    // 활성화 카테고리
    activeCategory: "Active Category",
    saveCurrentTab: "Save Current Tab",
    saveAllTabs: "Save All Tabs",

    // 카테고리
    categoryList: "Category List",
    newCategoryPlaceholder: "New category name",
    add: "Add",
    openAll: "Open All",
    deleteAll: "Delete All",
    rename: "Rename",
    delete: "Delete",
    deleteAllConfirm: 'Move all links in "{category}"<br>to the trash.',
    renamePrompt: 'Enter a new name for "{category}".',
    deleteCategoryPrompt:
      'Type the exact name of "{category}" to delete it.<br><small>Saved links will be moved to the trash.</small>',
    deleteWrongInput: "The name doesn't match. Please try again.",
    cannotDeleteLastCategory: "Cannot delete the last category.",

    // 휴지통
    trash: "Trash",
    emptyTrash: "Empty",
    emptyTrashConfirm: "Empty the trash.<br>This cannot be undone.",
    trashEmpty: "Trash is empty.",

    // URL
    noSavedUrls: "No saved URLs",
    restore: "Restore",

    // 알림 (background)
    saveComplete: "Saved",
    savedToCategory: "Saved to {category} category.",
    savedTabsToCategory: "{count} tabs saved to {category}.",


    // 툴팁
    goToGuide: "Go to detailed guide",
    goToShortcuts: "Change shortcuts",
    option: "Option",

    // URL 편집
    editTitle: "Name",
    editUrl: "URL",

    // Dark Mode
    darkMode: "Dark Mode",

    // Open All (단축키)
    openAllShortcut: "Open All",
    openAllTooltip_1: "Select a category to open.",
    openAllTooltip_2: "All links in the selected category will be opened.",
    openAllComplete: "Links Opened",
    openedTabsCount: "Opened {count} links.",

    // Quick Save
    quickSave: "Quick Save",
    selectCategory: "Select Category",
    quickSaveTooltip_1: "Select a category to save.",
    quickSaveTooltip_2: "Turn on 'Quick Save' in settings to save straight to the active category.",

    // 카테고리 이름 표시용
    defaultCategory: "Default",
    trashCategory: "Trash",

    // Extra messages
    addCategory: "Add category",
    edit: "Edit",
    deletePermanently: "Delete permanently",
    categorySettings: "Category settings",
    settings: "Settings",
    quickSaveDesc: "Shortcut saves go straight to the active category without asking",
    categoryExists: "A category with this name already exists.",
    invalidCategoryName: "This name can't be used.",
    alreadySaved: "Already saved.",
    nothingToSave: "Nothing to save (e.g. empty new tab).",
    noUrlsToOpen: "No links to open.",
    pickerTabsCount: "Select a category to save {count} tabs.",
    saveFailed: "Save failed",
    storageFull: "Not enough storage space to save.<br><small>A category has too many links, or total storage (about 100KB) is full. Empty the trash or split links into other categories.</small>",
  },
};
