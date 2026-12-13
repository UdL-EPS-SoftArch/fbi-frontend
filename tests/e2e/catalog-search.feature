Feature: Search and filter tests
  In order to quickly find the tests I'm interested in
  As a platform user
  I want to search the catalog by keyword and combine filters

  Background:
    Given there are searchable tests in two subjects

  Scenario: A keyword finds titles without caring about case or accents
    Given I am a visitor
    When I visit "/tests"
    And I search the catalog for the keyword in capitals and without accents
    Then the URL should keep the keyword
    And the catalog should list "official A, official B, custom A"

  Scenario: Subject and type filters are combined
    When I visit "/tests"
    And I search the catalog for the keyword in subject "A" with type "Official"
    Then the catalog should list "official A"

  Scenario: The most popular tests come first
    When I visit "/tests"
    And I search the catalog for the keyword sorted by "Most popular"
    Then the catalog should list in this order "official B, official A, custom A"

  Scenario: Reloading a shared URL keeps the filters
    When I open the catalog filtered by the keyword, difficulty "EASY" and tag "matrices"
    And I reload the page
    Then the catalog should list "official A"
    And the filters should show the keyword, difficulty "Easy" and tag "matrices"

  Scenario: No results offer to clear the filters
    When I visit "/tests?q=no-test-has-this-title"
    Then I should see the empty state "No tests match"
    When I follow the link "Clear filters"
    Then I should be on "/tests"
    And I should see the heading "Test catalog"

  Scenario: The filters fit on a phone
    Given I use a phone screen
    When I visit "/tests"
    Then the page should not scroll horizontally
